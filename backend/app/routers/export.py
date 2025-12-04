"""
DepSafe - Enhanced Export Module
---------------------------------
Generate comprehensive scan reports in multiple formats: JSON, CSV, PDF
Accessible via scan ID for automation (e.g., curl /report/pdf/{scan_id})
"""

from typing import List, Dict, Any, Optional
from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import Response, StreamingResponse
from pydantic import BaseModel
from io import BytesIO, StringIO
import json
import csv
from datetime import datetime

# PDF generation
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter, A4
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer, PageBreak, Image
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT
from reportlab.graphics.shapes import Drawing, Rect
from reportlab.graphics.charts.piecharts import Pie
from reportlab.graphics.charts.barcharts import VerticalBarChart

from app.core import database
from app.routers.auth import get_current_active_user

router = APIRouter(prefix="/export", tags=["export", "reports"])


class ExportRequest(BaseModel):
    summary: Dict[str, int]
    results: List[Dict[str, Any]]
    metadata: Dict[str, Any] = {}


def extract_repo_name(repo_url: str) -> str:
    """Extract repository name from URL."""
    if not repo_url:
        return "Unknown Repository"
    
    # Remove .git suffix if present
    repo_url = repo_url.rstrip('/').replace('.git', '')
    
    # Extract last part of URL
    parts = repo_url.split('/')
    if len(parts) >= 2:
        return f"{parts[-2]}/{parts[-1]}"
    return parts[-1] if parts else "Unknown Repository"


def create_severity_pie_chart(summary: Dict[str, int]) -> Drawing:
    """Create a pie chart showing vulnerability severity distribution."""
    drawing = Drawing(300, 200)
    
    # Filter out NONE and zero values
    data = []
    labels = []
    chart_colors = []
    
    severity_config = [
        ("CRITICAL", colors.HexColor('#dc2626')),
        ("HIGH", colors.HexColor('#ea580c')),
        ("MEDIUM", colors.HexColor('#f59e0b')),
        ("LOW", colors.HexColor('#84cc16')),
    ]
    
    for severity, color in severity_config:
        count = summary.get(severity, 0)
        if count > 0:
            data.append(count)
            labels.append(f"{severity}: {count}")
            chart_colors.append(color)
    
    if not data:
        # No vulnerabilities
        data = [1]
        labels = ["No Vulnerabilities"]
        chart_colors = [colors.HexColor('#10b981')]
    
    pie = Pie()
    pie.x = 100
    pie.y = 50
    pie.width = 150
    pie.height = 150
    pie.data = data
    pie.labels = labels
    pie.slices.strokeWidth = 0.5
    
    for i, color in enumerate(chart_colors):
        pie.slices[i].fillColor = color
    
    drawing.add(pie)
    return drawing


@router.get("/pdf/{scan_id}")
async def export_pdf_by_id(scan_id: int, current_user: dict = Depends(get_current_active_user)):
    """Generate comprehensive PDF report for a specific scan (accessible via curl)."""
    # Fetch scan from database
    scan = await database.get_scan(scan_id)
    
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    
    # Check if scan belongs to user
    if scan.get("user_id") != current_user.get("id"):
        raise HTTPException(status_code=403, detail="Access denied")
    
    buffer = BytesIO()
    
    # Create PDF document
    doc = SimpleDocTemplate(buffer, pagesize=letter, topMargin=0.5*inch, bottomMargin=0.5*inch)
    elements = []
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=26,
        textColor=colors.HexColor('#1e40af'),
        spaceAfter=10,
        alignment=TA_CENTER,
        fontName='Helvetica-Bold'
    )
    
    subtitle_style = ParagraphStyle(
        'Subtitle',
        parent=styles['Normal'],
        fontSize=11,
        textColor=colors.HexColor('#6b7280'),
        spaceAfter=20,
        alignment=TA_CENTER
    )
    
    heading_style = ParagraphStyle(
        'CustomHeading',
        parent=styles['Heading2'],
        fontSize=16,
        textColor=colors.HexColor('#1f2937'),
        spaceAfter=12,
        spaceBefore=20,
        fontName='Helvetica-Bold'
    )
    
    info_style = ParagraphStyle(
        'InfoStyle',
        parent=styles['Normal'],
        fontSize=10,
        textColor=colors.HexColor('#374151'),
        spaceAfter=6
    )
    
    # Header
    elements.append(Paragraph("🛡️ DepSafe Vulnerability Scan Report", title_style))
    elements.append(Paragraph(f"Generated: {datetime.now().strftime('%B %d, %Y at %H:%M:%S')}", subtitle_style))
    elements.append(Spacer(1, 0.2*inch))
    
    # Scan Information Section
    elements.append(Paragraph("📋 Scan Information", heading_style))
    
    repo_name = extract_repo_name(scan.get("repo_url", ""))
    scan_time = scan.get("timestamp", "Unknown")
    
    info_data = [
        ["Repository:", repo_name],
        ["Repository URL:", scan.get("repo_url", "N/A")],
        ["Provider:", scan.get("provider", "N/A").upper()],
        ["Scan Type:", scan.get("scan_type", "N/A").capitalize()],
        ["Scan Date:", scan_time],
        ["Total Dependencies:", str(scan.get("total_dependencies", 0))],
        ["Scan ID:", f"#{scan_id}"],
    ]
    
    info_table = Table(info_data, colWidths=[2*inch, 4.5*inch])
    info_table.setStyle(TableStyle([
        ('ALIGN', (0, 0), (0, -1), 'RIGHT'),
        ('ALIGN', (1, 0), (1, -1), 'LEFT'),
        ('FONTNAME', (0, 0), (0, -1), 'Helvetica-Bold'),
        ('FONTNAME', (1, 0), (1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 0), (-1, -1), 10),
        ('TEXTCOLOR', (0, 0), (0, -1), colors.HexColor('#6b7280')),
        ('TEXTCOLOR', (1, 0), (1, -1), colors.HexColor('#111827')),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('LINEBELOW', (0, 0), (-1, -2), 0.5, colors.HexColor('#e5e7eb')),
    ]))
    
    elements.append(info_table)
    elements.append(Spacer(1, 0.3*inch))
    
    # Vulnerability Summary Section
    elements.append(Paragraph("📊 Vulnerability Summary", heading_style))
    
    summary = scan.get("summary", {})
    total_vulns = sum([summary.get(sev, 0) for sev in ["CRITICAL", "HIGH", "MEDIUM", "LOW"]])
    
    summary_data = [
        ["Severity Level", "Count", "Percentage"],
        ["🔴 Critical", str(summary.get("CRITICAL", 0)), f"{(summary.get('CRITICAL', 0) / total_vulns * 100) if total_vulns > 0 else 0:.1f}%"],
        ["🟠 High", str(summary.get("HIGH", 0)), f"{(summary.get('HIGH', 0) / total_vulns * 100) if total_vulns > 0 else 0:.1f}%"],
        ["🟡 Medium", str(summary.get("MEDIUM", 0)), f"{(summary.get('MEDIUM', 0) / total_vulns * 100) if total_vulns > 0 else 0:.1f}%"],
        ["🟢 Low", str(summary.get("LOW", 0)), f"{(summary.get('LOW', 0) / total_vulns * 100) if total_vulns > 0 else 0:.1f}%"],
        ["", "", ""],
        ["Total Vulnerabilities", str(total_vulns), "100%"],
        ["Safe Dependencies", str(summary.get("NONE", 0)), "-"],
    ]
    
    summary_table = Table(summary_data, colWidths=[2.5*inch, 2*inch, 2*inch])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#1e40af')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 11),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
        ('TOPPADDING', (0, 0), (-1, 0), 12),
        ('BACKGROUND', (0, 1), (-1, 5), colors.white),
        ('GRID', (0, 0), (-1, 5), 1, colors.HexColor('#d1d5db')),
        ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
        ('FONTSIZE', (0, 1), (-1, -1), 10),
        ('LINEABOVE', (0, 6), (-1, 6), 2, colors.HexColor('#1e40af')),
        ('BACKGROUND', (0, 6), (-1, 6), colors.HexColor('#eff6ff')),
        ('FONTNAME', (0, 6), (-1, 6), 'Helvetica-Bold'),
        ('BACKGROUND', (0, 7), (-1, 7), colors.HexColor('#f0fdf4')),
    ]))
    
    elements.append(summary_table)
    elements.append(Spacer(1, 0.2*inch))
    
    # Add pie chart
    if total_vulns > 0:
        elements.append(create_severity_pie_chart(summary))
        elements.append(Spacer(1, 0.3*inch))
    
    # Detailed Vulnerabilities
    results = scan.get("results", [])
    vulnerable_results = [r for r in results if r.get("severity") != "NONE"]
    
    if vulnerable_results:
        elements.append(PageBreak())
        elements.append(Paragraph("🔍 Detailed Vulnerability Report", heading_style))
        elements.append(Spacer(1, 0.1*inch))
        
        # Group by severity
        for severity in ["CRITICAL", "HIGH", "MEDIUM", "LOW"]:
            severity_results = [r for r in vulnerable_results if r.get("severity") == severity]
            
            if severity_results:
                severity_icons = {
                    "CRITICAL": "🔴",
                    "HIGH": "🟠",
                    "MEDIUM": "🟡",
                    "LOW": "🟢"
                }
                
                elements.append(Paragraph(f"{severity_icons.get(severity, '')} {severity} Severity ({len(severity_results)} found)", heading_style))
                
                results_data = [["Package", "Version", "CVE/ID", "Fixed In", "Ecosystem"]]
                
                for result in severity_results[:50]:  # Limit to 50 per severity
                    results_data.append([
                        result.get("package", "")[:35],
                        result.get("version", "")[:15],
                        result.get("cve", "")[:30],
                        result.get("fixed_in", "N/A")[:15],
                        result.get("ecosystem", "")[:12]
                    ])
                
                results_table = Table(results_data, colWidths=[1.8*inch, 0.9*inch, 1.5*inch, 0.9*inch, 0.9*inch])
                results_table.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#374151')),
                    ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                    ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0, 0), (-1, 0), 9),
                    ('BOTTOMPADDING', (0, 0), (-1, 0), 10),
                    ('TOPPADDING', (0, 0), (-1, 0), 10),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#d1d5db')),
                    ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
                    ('FONTSIZE', (0, 1), (-1, -1), 8),
                    ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f9fafb')]),
                    ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
                    ('LEFTPADDING', (0, 0), (-1, -1), 6),
                    ('RIGHTPADDING', (0, 0), (-1, -1), 6),
                ]))
                
                elements.append(results_table)
                elements.append(Spacer(1, 0.2*inch))
    else:
        elements.append(Paragraph("✅ No vulnerabilities found! All dependencies are secure.", info_style))
    
    # Footer
    elements.append(Spacer(1, 0.5*inch))
    footer_style = ParagraphStyle(
        'Footer',
        parent=styles['Normal'],
        fontSize=8,
        textColor=colors.HexColor('#9ca3af'),
        alignment=TA_CENTER
    )
    elements.append(Paragraph("DepSafe v0.3.0 • Powered by OSV.dev • https://osv.dev", footer_style))
    elements.append(Paragraph(f"Report generated for user: {current_user.get('username')}", footer_style))
    
    # Build PDF
    doc.build(elements)
    
    # Get PDF content
    pdf_content = buffer.getvalue()
    buffer.close()
    
    repo_safe_name = repo_name.replace('/', '_')
    filename = f"depsafe_{repo_safe_name}_scan{scan_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.pdf"
    
    return Response(
        content=pdf_content,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename={filename}"
        }
    )


@router.get("/csv/{scan_id}")
async def export_csv_by_id(scan_id: int, current_user: dict = Depends(get_current_active_user)):
    """Generate CSV report for a specific scan (accessible via curl)."""
    # Fetch scan from database
    scan = await database.get_scan(scan_id)
    
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    
    # Check if scan belongs to user
    if scan.get("user_id") != current_user.get("id"):
        raise HTTPException(status_code=403, detail="Access denied")
    
    output = StringIO()
    writer = csv.writer(output)
    
    # Write metadata header
    repo_name = extract_repo_name(scan.get("repo_url", ""))
    writer.writerow(["DepSafe Vulnerability Scan Report"])
    writer.writerow(["Repository", repo_name])
    writer.writerow(["Repository URL", scan.get("repo_url", "N/A")])
    writer.writerow(["Provider", scan.get("provider", "N/A").upper()])
    writer.writerow(["Scan Date", scan.get("timestamp", "Unknown")])
    writer.writerow(["Total Dependencies", scan.get("total_dependencies", 0)])
    writer.writerow(["Scan ID", f"#{scan_id}"])
    writer.writerow([])
    
    # Write summary
    writer.writerow(["Vulnerability Summary"])
    summary = scan.get("summary", {})
    writer.writerow(["Severity", "Count"])
    writer.writerow(["Critical", summary.get("CRITICAL", 0)])
    writer.writerow(["High", summary.get("HIGH", 0)])
    writer.writerow(["Medium", summary.get("MEDIUM", 0)])
    writer.writerow(["Low", summary.get("LOW", 0)])
    writer.writerow(["None", summary.get("NONE", 0)])
    writer.writerow([])
    
    # Write detailed results header
    writer.writerow(["Detailed Vulnerability Report"])
    writer.writerow(["Package", "Version", "Severity", "CVE/ID", "Fixed In", "Ecosystem", "Description"])
    
    # Write data rows
    for result in scan.get("results", []):
        writer.writerow([
            result.get("package", ""),
            result.get("version", ""),
            result.get("severity", ""),
            result.get("cve", ""),
            result.get("fixed_in", "N/A"),
            result.get("ecosystem", ""),
            result.get("description", "")[:100]  # Truncate long descriptions
        ])
    
    csv_content = output.getvalue()
    output.close()
    
    repo_safe_name = repo_name.replace('/', '_')
    filename = f"depsafe_{repo_safe_name}_scan{scan_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename={filename}"
        }
    )


@router.get("/json/{scan_id}")
async def export_json_by_id(scan_id: int, current_user: dict = Depends(get_current_active_user)):
    """Generate JSON report for a specific scan (accessible via curl)."""
    # Fetch scan from database
    scan = await database.get_scan(scan_id)
    
    if not scan:
        raise HTTPException(status_code=404, detail="Scan not found")
    
    # Check if scan belongs to user
    if scan.get("user_id") != current_user.get("id"):
        raise HTTPException(status_code=403, detail="Access denied")
    
    repo_name = extract_repo_name(scan.get("repo_url", ""))
    
    data = {
        "report_metadata": {
            "generated_at": datetime.utcnow().isoformat(),
            "scan_id": scan_id,
            "repository": repo_name,
            "repository_url": scan.get("repo_url"),
            "provider": scan.get("provider"),
            "scan_type": scan.get("scan_type"),
            "scan_date": scan.get("timestamp"),
            "total_dependencies": scan.get("total_dependencies"),
        },
        "summary": scan.get("summary", {}),
        "results": scan.get("results", []),
        "metadata": scan.get("metadata", {})
    }
    
    json_str = json.dumps(data, indent=2)
    
    repo_safe_name = repo_name.replace('/', '_')
    filename = f"depsafe_{repo_safe_name}_scan{scan_id}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    
    return Response(
        content=json_str,
        media_type="application/json",
        headers={
            "Content-Disposition": f"attachment; filename={filename}"
        }
    )


# Legacy endpoints (kept for backward compatibility)
@router.post("/json")
async def export_json(payload: ExportRequest):
    """Export scan results as JSON (legacy endpoint)."""
    data = {
        "generated_at": datetime.utcnow().isoformat(),
        "summary": payload.summary,
        "results": payload.results,
        "metadata": payload.metadata
    }
    
    json_str = json.dumps(data, indent=2)
    
    return Response(
        content=json_str,
        media_type="application/json",
        headers={
            "Content-Disposition": f"attachment; filename=depsafe_scan_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        }
    )


@router.post("/csv")
async def export_csv(payload: ExportRequest):
    """Export scan results as CSV (legacy endpoint)."""
    output = StringIO()
    writer = csv.writer(output)
    
    # Write header
    writer.writerow(["Package", "Version", "Severity", "CVE", "Fixed In", "Ecosystem"])
    
    # Write data rows
    for result in payload.results:
        writer.writerow([
            result.get("package", ""),
            result.get("version", ""),
            result.get("severity", ""),
            result.get("cve", ""),
            result.get("fixed_in", ""),
            result.get("ecosystem", "")
        ])
    
    csv_content = output.getvalue()
    output.close()
    
    return Response(
        content=csv_content,
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=depsafe_scan_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
        }
    )
