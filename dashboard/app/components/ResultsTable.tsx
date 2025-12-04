"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronUp, Search, Filter } from "lucide-react";

interface ResultsTableProps {
    results: any[];
}

export default function ResultsTable({ results }: ResultsTableProps) {
    const [expandedRow, setExpandedRow] = useState<number | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [severityFilter, setSeverityFilter] = useState("ALL");
    const [sortBy, setSortBy] = useState<"package" | "severity">("severity");
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

    // Filter results
    let filteredResults = results.filter(r => {
        const matchesSearch = r.package?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesSeverity = severityFilter === "ALL" || r.severity === severityFilter;
        return matchesSearch && matchesSeverity;
    });

    // Sort results
    filteredResults = [...filteredResults].sort((a, b) => {
        if (sortBy === "package") {
            return sortOrder === "asc"
                ? a.package.localeCompare(b.package)
                : b.package.localeCompare(a.package);
        } else {
            const severityOrder = { CRITICAL: 4, HIGH: 3, MEDIUM: 2, LOW: 1, NONE: 0 };
            const aVal = severityOrder[a.severity as keyof typeof severityOrder] || 0;
            const bVal = severityOrder[b.severity as keyof typeof severityOrder] || 0;
            return sortOrder === "asc" ? aVal - bVal : bVal - aVal;
        }
    });

    const toggleSort = (column: "package" | "severity") => {
        if (sortBy === column) {
            setSortOrder(sortOrder === "asc" ? "desc" : "asc");
        } else {
            setSortBy(column);
            setSortOrder("desc");
        }
    };

    const getSeverityBadge = (severity: string) => {
        const classes: { [key: string]: string } = {
            CRITICAL: "badge-critical",
            HIGH: "badge-high",
            MEDIUM: "badge-medium",
            LOW: "badge-low",
            NONE: "badge-none",
        };
        return <span className={`badge ${classes[severity] || "badge-none"}`}>{severity}</span>;
    };

    return (
        <div className="animate-fade-in">
            {/* Filters */}
            <div style={{ display: "flex", gap: "1rem", marginBottom: "1rem", flexWrap: "wrap" }}>
                <div style={{ flex: "1 1 300px", position: "relative" }}>
                    <Search size={18} style={{ position: "absolute", left: "0.75rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-tertiary)" }} />
                    <input
                        type="text"
                        placeholder="Search packages..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{
                            width: "100%",
                            padding: "0.5rem 0.75rem 0.5rem 2.5rem",
                            borderRadius: "var(--border-radius-sm)",
                            border: "1px solid var(--border-color)",
                            fontSize: "0.875rem",
                        }}
                    />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <Filter size={18} color="var(--text-tertiary)" />
                    <select
                        value={severityFilter}
                        onChange={(e) => setSeverityFilter(e.target.value)}
                        style={{
                            padding: "0.5rem 0.75rem",
                            borderRadius: "var(--border-radius-sm)",
                            border: "1px solid var(--border-color)",
                            fontSize: "0.875rem",
                        }}
                    >
                        <option value="ALL">All Severities</option>
                        <option value="CRITICAL">Critical</option>
                        <option value="HIGH">High</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="LOW">Low</option>
                        <option value="NONE">None</option>
                    </select>
                </div>
            </div>

            {/* Results count */}
            <div style={{ marginBottom: "0.75rem", fontSize: "0.875rem", color: "var(--text-secondary)" }}>
                Showing {filteredResults.length} of {results.length} dependencies
            </div>

            {/* Table */}
            <div style={{ overflowX: "auto", borderRadius: "var(--border-radius)", border: "1px solid var(--border-color)" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem" }}>
                    <thead>
                        <tr style={{ background: "var(--bg-tertiary)" }}>
                            <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600, cursor: "pointer" }} onClick={() => toggleSort("package")}>
                                Package {sortBy === "package" && (sortOrder === "asc" ? "↑" : "↓")}
                            </th>
                            <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600 }}>Version</th>
                            <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600, cursor: "pointer" }} onClick={() => toggleSort("severity")}>
                                Severity {sortBy === "severity" && (sortOrder === "asc" ? "↑" : "↓")}
                            </th>
                            <th style={{ textAlign: "left", padding: "0.75rem", fontWeight: 600 }}>Ecosystem</th>
                            <th style={{ textAlign: "center", padding: "0.75rem", fontWeight: 600, width: "50px" }}></th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredResults.length === 0 ? (
                            <tr>
                                <td colSpan={5} style={{ textAlign: "center", padding: "2rem", color: "var(--text-secondary)" }}>
                                    No results found
                                </td>
                            </tr>
                        ) : (
                            filteredResults.map((result, idx) => (
                                <React.Fragment key={idx}>
                                    <tr
                                        style={{
                                            borderBottom: "1px solid var(--border-color)",
                                            background: expandedRow === idx ? "var(--bg-secondary)" : "transparent",
                                            transition: "background 0.2s",
                                        }}
                                    >
                                        <td style={{ padding: "0.75rem", fontWeight: 500 }}>{result.package}</td>
                                        <td style={{ padding: "0.75rem", color: "var(--text-secondary)" }}>{result.version}</td>
                                        <td style={{ padding: "0.75rem" }}>{getSeverityBadge(result.severity)}</td>
                                        <td style={{ padding: "0.75rem", color: "var(--text-secondary)" }}>{result.ecosystem}</td>
                                        <td style={{ padding: "0.75rem", textAlign: "center" }}>
                                            {result.cve && result.cve !== "—" && (
                                                <button
                                                    onClick={() => setExpandedRow(expandedRow === idx ? null : idx)}
                                                    style={{
                                                        background: "none",
                                                        border: "none",
                                                        cursor: "pointer",
                                                        color: "var(--primary)",
                                                        padding: "0.25rem",
                                                    }}
                                                >
                                                    {expandedRow === idx ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                    {expandedRow === idx && result.cve && result.cve !== "—" && (
                                        <tr style={{ background: "var(--bg-secondary)" }}>
                                            <td colSpan={5} style={{ padding: "1rem", borderBottom: "1px solid var(--border-color)" }}>
                                                <div style={{ fontSize: "0.875rem" }}>
                                                    <div style={{ marginBottom: "0.5rem" }}>
                                                        <strong>CVE IDs:</strong> {result.cve}
                                                    </div>
                                                    {result.fixed_in && result.fixed_in !== "—" && (
                                                        <div style={{ marginBottom: "0.5rem" }}>
                                                            <strong>Fixed in version:</strong> {result.fixed_in}
                                                        </div>
                                                    )}
                                                    <div style={{ color: "var(--text-secondary)", fontSize: "0.8125rem" }}>
                                                        Update to the fixed version to resolve this vulnerability.
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </React.Fragment>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
