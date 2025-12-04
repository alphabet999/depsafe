"""
DepSafe - Dependency Risk Scoring Module
----------------------------------------
Takes raw OSV vulnerability scan results and produces
a structured, normalized list with risk levels and metadata.

Each input item should have at least:
{
    "name": str,
    "version": str,
    "ecosystem": str,
    "vulns": [ ... ]   # Optional list of vulnerability dicts
}

The output will be:
[
    {
        "package": str,
        "version": str,
        "severity": str,
        "cve": str,
        "fixed_in": str,
        "ecosystem": str
    },
    ...
]
"""

from typing import List, Dict, Any
import re


# ------------------------------------------------------------
# Helper function: assign severity label based on numeric score
# ------------------------------------------------------------
def classify_severity(score: float | None) -> str:
    """Convert numeric CVSS-like score to text label."""
    if score is None:
        return "NONE"
    if score >= 9.0:
        return "CRITICAL"
    elif score >= 7.0:
        return "HIGH"
    elif score >= 4.0:
        return "MEDIUM"
    elif score > 0:
        return "LOW"
    else:
        return "NONE"

SEVERITY_MAP = {
    "CRITICAL": 9.0,
    "HIGH": 7.0,
    "MODERATE": 5.0,
    "MEDIUM": 5.0,
    "LOW": 2.0,
    "NONE": 0.0
}

def parse_cvss_score(cvss_vector: str) -> float:
    """
    Parse a CVSS vector string to extract the base score.
    CVSS vectors look like: "CVSS:3.1/AV:N/AC:H/PR:N/UI:N/S:C/C:H/I:N/A:N"
    
    This is a simplified parser that estimates the score based on key metrics.
    For production use, consider using a full CVSS calculator library.
    """
    try:
        # Extract version
        if "CVSS:3" in cvss_vector or "CVSS:4" in cvss_vector:
            # CVSS v3/v4 scoring
            score = 0.0
            
            # Attack Vector (AV)
            if "AV:N" in cvss_vector:  # Network
                score += 3.0
            elif "AV:A" in cvss_vector:  # Adjacent
                score += 2.0
            elif "AV:L" in cvss_vector:  # Local
                score += 1.5
            elif "AV:P" in cvss_vector:  # Physical
                score += 0.5
            
            # Attack Complexity (AC)
            if "AC:L" in cvss_vector:  # Low
                score += 2.0
            elif "AC:H" in cvss_vector:  # High
                score += 1.0
            
            # Privileges Required (PR)
            if "PR:N" in cvss_vector:  # None
                score += 2.0
            elif "PR:L" in cvss_vector:  # Low
                score += 1.0
            elif "PR:H" in cvss_vector:  # High
                score += 0.5
            
            # Impact metrics (C:Confidentiality, I:Integrity, A:Availability)
            for metric in ["C:", "I:", "A:"]:
                if f"{metric}H" in cvss_vector:  # High
                    score += 1.5
                elif f"{metric}L" in cvss_vector:  # Low
                    score += 0.5
            
            return min(score, 10.0)  # Cap at 10.0
        
        elif "CVSS:2" in cvss_vector or "AV:" in cvss_vector:
            # CVSS v2 scoring (simplified)
            score = 0.0
            
            # Access Vector
            if "AV:N" in cvss_vector:  # Network
                score += 3.0
            elif "AV:A" in cvss_vector:  # Adjacent
                score += 2.0
            elif "AV:L" in cvss_vector:  # Local
                score += 1.0
            
            # Access Complexity
            if "AC:L" in cvss_vector:  # Low
                score += 2.0
            elif "AC:M" in cvss_vector:  # Medium
                score += 1.5
            elif "AC:H" in cvss_vector:  # High
                score += 1.0
            
            # Impact
            for metric in ["C:", "I:", "A:"]:
                if f"{metric}C" in cvss_vector:  # Complete
                    score += 1.5
                elif f"{metric}P" in cvss_vector:  # Partial
                    score += 1.0
                elif f"{metric}N" in cvss_vector:  # None
                    score += 0.0
            
            return min(score, 10.0)
        
    except Exception as e:
        print(f"Error parsing CVSS vector '{cvss_vector}': {e}")
    
    return 0.0

def get_severity_data(vuln: Dict[str, Any]) -> tuple[float, str]:
    """Extract score and severity label from a vulnerability object."""
    
    # 1. Try severity array (standard OSV field with CVSS vectors)
    severity_list = vuln.get("severity", [])
    if severity_list and isinstance(severity_list, list):
        for sev_item in severity_list:
            if isinstance(sev_item, dict):
                sev_type = sev_item.get("type", "")
                sev_score = sev_item.get("score", "")
                
                # Parse CVSS vectors
                if sev_type in ["CVSS_V2", "CVSS_V3", "CVSS_V4"] and sev_score:
                    score = parse_cvss_score(sev_score)
                    if score > 0:
                        severity_label = classify_severity(score)
                        return score, severity_label
    
    # 2. Try database_specific.severity (common in GHSA/NPM)
    db_spec = vuln.get("database_specific", {})
    sev_str = db_spec.get("severity", "").upper()
    if sev_str in SEVERITY_MAP:
        return SEVERITY_MAP[sev_str], sev_str if sev_str != "MODERATE" else "MEDIUM"
    
    # 3. Try to extract from affected[].severity (package-specific severity)
    affected = vuln.get("affected", [])
    for aff in affected:
        aff_severity = aff.get("severity", [])
        if aff_severity and isinstance(aff_severity, list):
            for sev_item in aff_severity:
                if isinstance(sev_item, dict):
                    sev_type = sev_item.get("type", "")
                    sev_score = sev_item.get("score", "")
                    
                    if sev_type in ["CVSS_V2", "CVSS_V3", "CVSS_V4"] and sev_score:
                        score = parse_cvss_score(sev_score)
                        if score > 0:
                            severity_label = classify_severity(score)
                            return score, severity_label
    
    return 0.0, "NONE"

# ------------------------------------------------------------
# Main function: compute risk scores
# ------------------------------------------------------------
def score_results(results: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    Safely normalize and score vulnerability data from OSV.
    Prevents crashes on incomplete or malformed entries.
    """
    scored = []

    for pkg in results:
        try:
            # Extract vulnerability list
            vulns = pkg.get("vulns", [])
            
            # Find the vulnerability with the highest severity score
            best_vuln = None
            max_score = -1.0
            final_severity = "NONE"

            for v in vulns:
                score, sev_label = get_severity_data(v)
                if score > max_score:
                    max_score = score
                    best_vuln = v
                    final_severity = sev_label
            
            # Defensive defaults
            aliases = []
            fixed_in = "—"
            description = ""

            # Safely extract fields if best exists
            if best_vuln:
                aliases = best_vuln.get("aliases") or [best_vuln.get("id")]
                fixed_in = "—" # Logic to find fixed version is complex, skipping for now
                description = best_vuln.get("summary") or best_vuln.get("details") or ""
                
                # Try to find fixed version in 'affected'
                affected = best_vuln.get("affected", [])
                for aff in affected:
                    if aff.get("package", {}).get("name") == pkg.get("package"):
                        ranges = aff.get("ranges", [])
                        for r in ranges:
                            for event in r.get("events", []):
                                if "fixed" in event:
                                    fixed_in = event["fixed"]
                                    break
            
            # Normalize package naming across ecosystems
            pkg_name = (
                pkg.get("name")
                or pkg.get("package")
                or pkg.get("dep_name")
                or "Unknown"
            )

            scored.append({
                "package": pkg_name,
                "version": pkg.get("version") or "—",
                "severity": final_severity,
                "cve": ", ".join(aliases) if aliases else "—",
                "fixed_in": fixed_in,
                "ecosystem": pkg.get("ecosystem") or "—",
                "description": description,
            })

        except Exception as e:
            # Log any parsing errors but continue
            print(f"Error scoring package {pkg}: {e}")
            scored.append({
                "package": pkg.get("name", "Unknown"),
                "version": pkg.get("version", "—"),
                "severity": "NONE", # Default to NONE on error
                "cve": "Error",
                "fixed_in": "—",
                "ecosystem": pkg.get("ecosystem", "—"),
            })

    return scored


# ------------------------------------------------------------
# Optional utility: aggregate summary statistics
# ------------------------------------------------------------
def summarize(scored_results: List[Dict[str, Any]]) -> Dict[str, int]:
    """Count packages by severity levels."""
    summary = {"CRITICAL": 0, "HIGH": 0, "MEDIUM": 0, "LOW": 0, "NONE": 0}
    for r in scored_results:
        sev = r.get("severity", "NONE").upper()
        if sev in summary:
            summary[sev] += 1
        else:
            summary["NONE"] += 1
    return summary
