"use client";

import React, { useState, useEffect } from "react";
import { History, Trash2, GitCompare, Clock, ExternalLink, TrendingUp, TrendingDown } from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "../context/AuthContext";

interface ScanHistoryProps {
    onLoadScan: (scan: any) => void;
    refreshTrigger?: number;
}

export default function ScanHistory({ onLoadScan, refreshTrigger = 0 }: ScanHistoryProps) {
    const [scans, setScans] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [compareMode, setCompareMode] = useState(false);
    const [selectedScans, setSelectedScans] = useState<number[]>([]);
    const [comparison, setComparison] = useState<any | null>(null);
    const { token } = useAuth();

    const backendBase = (process.env.NEXT_PUBLIC_API_URL || "https://localhost:8000").trim();

    useEffect(() => {
        loadScans();
    }, [refreshTrigger]);

    const loadScans = async () => {
        setLoading(true);
        try {
            const response = await fetch(`${backendBase}/history/list?limit=20`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setScans(data.scans || []);
            }
        } catch (error) {
            console.error("Failed to load scan history:", error);
        } finally {
            setLoading(false);
        }
    };

    const deleteScan = async (scanId: number) => {
        if (!confirm("Are you sure you want to delete this scan?")) return;

        try {
            const response = await fetch(`${backendBase}/history/${scanId}`, {
                method: "DELETE",
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                setScans(scans.filter(s => s.id !== scanId));
            }
        } catch (error) {
            alert("Failed to delete scan");
        }
    };

    const loadFullScan = async (scanId: number) => {
        try {
            const response = await fetch(`${backendBase}/history/${scanId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const scan = await response.json();
                onLoadScan({
                    id: scan.id,
                    summary: scan.summary,
                    results: scan.results,
                });
            }
        } catch (error) {
            alert("Failed to load scan");
        }
    };

    const toggleScanSelection = (scanId: number) => {
        if (selectedScans.includes(scanId)) {
            setSelectedScans(selectedScans.filter(id => id !== scanId));
        } else if (selectedScans.length < 2) {
            setSelectedScans([...selectedScans, scanId]);
        }
    };

    const compareSelectedScans = async () => {
        if (selectedScans.length !== 2) return;

        try {
            const response = await fetch(`${backendBase}/history/compare/${selectedScans[0]}/${selectedScans[1]}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (response.ok) {
                const data = await response.json();
                setComparison(data);
            }
        } catch (error) {
            alert("Failed to compare scans");
        }
    };

    if (scans.length === 0 && !loading) {
        return (
            <div className="card" style={{ textAlign: "center", padding: "2rem" }}>
                <History size={48} color="var(--text-tertiary)" style={{ margin: "0 auto 1rem" }} />
                <p style={{ color: "var(--text-secondary)" }}>No scan history yet. Run a scan to get started!</p>
            </div>
        );
    }

    return (
        <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
                <h3 style={{ fontSize: "1.25rem", fontWeight: 600, display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <History size={24} />
                    Scan History
                </h3>
                <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button
                        onClick={() => {
                            setCompareMode(!compareMode);
                            setSelectedScans([]);
                            setComparison(null);
                        }}
                        style={{
                            padding: "0.5rem 0.75rem",
                            borderRadius: "var(--border-radius-sm)",
                            border: `1px solid ${compareMode ? "var(--primary)" : "var(--border-color)"}`,
                            background: compareMode ? "var(--primary)" : "transparent",
                            color: compareMode ? "white" : "var(--text-primary)",
                            fontSize: "0.875rem",
                            fontWeight: 500,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "0.5rem",
                        }}
                    >
                        <GitCompare size={16} />
                        {compareMode ? "Cancel" : "Compare"}
                    </button>
                    {compareMode && selectedScans.length === 2 && (
                        <button
                            onClick={compareSelectedScans}
                            style={{
                                padding: "0.5rem 0.75rem",
                                borderRadius: "var(--border-radius-sm)",
                                border: "none",
                                background: "var(--secondary)",
                                color: "white",
                                fontSize: "0.875rem",
                                fontWeight: 600,
                                cursor: "pointer",
                            }}
                        >
                            Compare Selected
                        </button>
                    )}
                </div>
            </div>

            {comparison && (
                <div style={{ marginBottom: "1.5rem", padding: "1.5rem", background: "var(--bg-secondary)", borderRadius: "var(--border-radius-md)", border: "1px solid var(--border-color)" }}>
                    <h4 style={{ fontWeight: 700, marginBottom: "1rem", fontSize: "1.1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <GitCompare size={20} />
                        Comparison Trends
                    </h4>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
                        {[
                            { label: "Critical", key: "critical", color: "#dc2626" },
                            { label: "High", key: "high", color: "#ea580c" },
                            { label: "Medium", key: "medium", color: "#f59e0b" },
                            { label: "Low", key: "low", color: "#3b82f6" }
                        ].map(({ label, key, color }) => {
                            const change = comparison.changes?.[key] || 0;
                            const isPositive = change > 0;
                            const isNegative = change < 0;
                            const isNeutral = change === 0;

                            return (
                                <div key={key} className="card" style={{ padding: "1rem", textAlign: "center", borderLeft: `4px solid ${color}` }}>
                                    <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", textTransform: "uppercase", fontWeight: 600, marginBottom: "0.5rem" }}>
                                        {label}
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", fontSize: "1.5rem", fontWeight: 700 }}>
                                        <span style={{ color: isNeutral ? "var(--text-primary)" : isPositive ? "#dc2626" : "#10b981" }}>
                                            {isPositive ? "+" : ""}{change}
                                        </span>
                                        {isPositive && <TrendingUp size={20} color="#dc2626" />}
                                        {isNegative && <TrendingDown size={20} color="#10b981" />}
                                        {isNeutral && <span style={{ fontSize: "1rem", color: "var(--text-tertiary)" }}>-</span>}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div style={{ display: "grid", gap: "1rem" }}>
                        {comparison.new_vulnerabilities?.length > 0 && (
                            <div style={{ padding: "1rem", background: "#fee2e2", borderRadius: "var(--border-radius-sm)", border: "1px solid #fecaca" }}>
                                <strong style={{ color: "#991b1b", display: "block", marginBottom: "0.5rem" }}>⚠️ New Vulnerabilities Found:</strong>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                                    {comparison.new_vulnerabilities.map((v: string) => (
                                        <span key={v} style={{ background: "white", padding: "0.25rem 0.5rem", borderRadius: "4px", fontSize: "0.85rem", border: "1px solid #fca5a5", color: "#7f1d1d" }}>
                                            {v}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {comparison.resolved_vulnerabilities?.length > 0 && (
                            <div style={{ padding: "1rem", background: "#d1fae5", borderRadius: "var(--border-radius-sm)", border: "1px solid #a7f3d0" }}>
                                <strong style={{ color: "#065f46", display: "block", marginBottom: "0.5rem" }}>✅ Resolved Vulnerabilities:</strong>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
                                    {comparison.resolved_vulnerabilities.map((v: string) => (
                                        <span key={v} style={{ background: "white", padding: "0.25rem 0.5rem", borderRadius: "4px", fontSize: "0.85rem", border: "1px solid #6ee7b7", color: "#064e3b" }}>
                                            {v}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {comparison.new_vulnerabilities?.length === 0 && comparison.resolved_vulnerabilities?.length === 0 && (
                            <div style={{ textAlign: "center", color: "var(--text-secondary)", padding: "1rem", fontStyle: "italic" }}>
                                No changes in vulnerabilities detected between these scans.
                            </div>
                        )}
                    </div>
                </div>
            )}

            <div style={{ maxHeight: "400px", overflowY: "auto" }}>
                {scans.map((scan) => (
                    <div
                        key={scan.id}
                        style={{
                            padding: "0.75rem",
                            borderBottom: "1px solid var(--border-color)",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            background: selectedScans.includes(scan.id) ? "var(--bg-secondary)" : "transparent",
                        }}
                    >
                        <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
                                {compareMode && (
                                    <input
                                        type="checkbox"
                                        checked={selectedScans.includes(scan.id)}
                                        onChange={() => toggleScanSelection(scan.id)}
                                        disabled={!selectedScans.includes(scan.id) && selectedScans.length >= 2}
                                    />
                                )}
                                <Clock size={14} color="var(--text-tertiary)" />
                                <span style={{ fontSize: "0.875rem", fontWeight: 500 }}>
                                    {format(new Date(scan.timestamp.endsWith("Z") || scan.timestamp.includes("+") ? scan.timestamp : scan.timestamp + "Z"), "MMM dd, yyyy HH:mm")}
                                </span>
                            </div>
                            {scan.repo_url && (
                                <div style={{ fontSize: "0.8125rem", color: "var(--text-secondary)", marginLeft: compareMode ? "1.5rem" : "0" }}>
                                    {scan.provider}: {scan.repo_url}
                                </div>
                            )}
                            <div style={{ fontSize: "0.8125rem", color: "var(--text-tertiary)", marginLeft: compareMode ? "1.5rem" : "0" }}>
                                {scan.total_dependencies} dependencies •
                                {Object.entries((scan.summary as Record<string, number>) || {}).filter(([k, v]) => k !== "NONE" && v > 0).length > 0
                                    ? ` ${Object.entries((scan.summary as Record<string, number>) || {}).filter(([k, v]) => k !== "NONE").reduce((sum, [, v]) => sum + v, 0)} vulnerabilities`
                                    : " No vulnerabilities"}
                            </div>
                        </div>
                        <div style={{ display: "flex", gap: "0.5rem" }}>
                            <button
                                onClick={() => loadFullScan(scan.id)}
                                style={{
                                    padding: "0.375rem 0.75rem",
                                    borderRadius: "var(--border-radius-sm)",
                                    border: "1px solid var(--primary)",
                                    background: "transparent",
                                    color: "var(--primary)",
                                    fontSize: "0.8125rem",
                                    fontWeight: 500,
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "0.25rem",
                                }}
                            >
                                <ExternalLink size={14} />
                                Load
                            </button>
                            <button
                                onClick={() => deleteScan(scan.id)}
                                style={{
                                    padding: "0.375rem",
                                    borderRadius: "var(--border-radius-sm)",
                                    border: "1px solid var(--danger)",
                                    background: "transparent",
                                    color: "var(--danger)",
                                    cursor: "pointer",
                                }}
                            >
                                <Trash2 size={14} />
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
