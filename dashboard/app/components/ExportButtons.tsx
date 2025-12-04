"use client";

import React, { useState } from "react";
import { Download, FileJson, FileText, FileType } from "lucide-react";

interface ExportButtonsProps {
    scanId?: number;
    // Legacy props for backward compatibility
    summary?: { [key: string]: number };
    results?: any[];
    metadata?: any;
    token?: string;
}

export default function ExportButtons({ scanId, summary, results, metadata = {}, token }: ExportButtonsProps) {
    console.log("ExportButtons rendered with scanId:", scanId);
    const [loading, setLoading] = useState<string | null>(null);
    const backendBase = (process.env.NEXT_PUBLIC_API_URL || "https://localhost:8000").trim();

    const exportData = async (format: "json" | "csv" | "pdf") => {
        setLoading(format);
        try {
            let response;
            const effectiveToken = token || localStorage.getItem('token');

            // Use new scan ID-based endpoint if scanId is provided
            if (scanId) {
                response = await fetch(`${backendBase}/export/${format}/${scanId}`, {
                    method: "GET",
                    headers: {
                        "Authorization": `Bearer ${effectiveToken}`,
                    },
                });
            } else {
                // Fallback to legacy endpoint for backward compatibility
                response = await fetch(`${backendBase}/export/${format}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ summary, results, metadata }),
                });
            }

            if (!response.ok) {
                throw new Error(`Export failed: ${response.statusText}`);
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;

            const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, -5);
            const extensions = { json: "json", csv: "csv", pdf: "pdf" };
            a.download = `depsafe_scan_${scanId || timestamp}.${extensions[format]}`;

            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
        } catch (error: any) {
            alert(error.message || "Export failed");
        } finally {
            setLoading(null);
        }
    };

    const buttons = [
        { format: "json" as const, label: "JSON", icon: FileJson, color: "#2563eb" },
        { format: "csv" as const, label: "CSV", icon: FileText, color: "#10b981" },
        { format: "pdf" as const, label: "PDF", icon: FileType, color: "#ef4444" },
    ];

    return (
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            {buttons.map(({ format, label, icon: Icon, color }) => (
                <button
                    key={format}
                    onClick={() => exportData(format)}
                    disabled={loading !== null}
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        padding: "0.5rem 1rem",
                        borderRadius: "var(--border-radius-sm)",
                        border: `1px solid ${color}`,
                        background: loading === format ? color : "transparent",
                        color: loading === format ? "white" : color,
                        fontSize: "0.875rem",
                        fontWeight: 600,
                        cursor: loading !== null ? "not-allowed" : "pointer",
                        transition: "all 0.2s",
                    }}
                    className="hover:opacity-80"
                >
                    {loading === format ? (
                        <div className="spinner" style={{ width: 16, height: 16, border: "2px solid white", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.6s linear infinite" }} />
                    ) : (
                        <Icon size={16} />
                    )}
                    {loading === format ? "Exporting..." : `Export ${label}`}
                </button>
            ))}
        </div>
    );
}
