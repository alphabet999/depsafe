"use client";

import React, { useEffect, useState } from "react";
import { TrendingUp, TrendingDown, Shield, AlertTriangle } from "lucide-react";

interface SummaryCardsProps {
    summary: { [key: string]: number };
}

function AnimatedCounter({ value, duration = 1000 }: { value: number; duration?: number }) {
    const [count, setCount] = useState(0);

    useEffect(() => {
        let start = 0;
        const end = value;
        const increment = end / (duration / 16);

        const timer = setInterval(() => {
            start += increment;
            if (start >= end) {
                setCount(end);
                clearInterval(timer);
            } else {
                setCount(Math.floor(start));
            }
        }, 16);

        return () => clearInterval(timer);
    }, [value, duration]);

    return <span>{count}</span>;
}

export default function ScanSummaryCards({ summary }: SummaryCardsProps) {
    const cards = [
        { key: "CRITICAL", label: "Critical", color: "#dc2626", icon: AlertTriangle },
        { key: "HIGH", label: "High", color: "#ea580c", icon: TrendingUp },
        { key: "MEDIUM", label: "Medium", color: "#f59e0b", icon: TrendingDown },
        { key: "LOW", label: "Low", color: "#3b82f6", icon: Shield },
    ];

    const totalVulns = Object.entries(summary)
        .filter(([key]) => key !== "NONE")
        .reduce((sum, [, val]) => sum + val, 0);

    return (
        <div
            style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                gap: "1rem",
                marginBottom: "1.5rem",
            }}
            className="animate-fade-in"
        >
            {cards.map(({ key, label, color, icon: Icon }) => {
                const value = summary[key] || 0;
                return (
                    <div
                        key={key}
                        className="card"
                        style={{
                            background: `linear-gradient(135deg, ${color}15 0%, ${color}05 100%)`,
                            borderLeft: `4px solid ${color}`,
                            padding: "1.25rem",
                        }}
                    >
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                            <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase" }}>
                                {label}
                            </span>
                            <Icon size={20} color={color} />
                        </div>
                        <div style={{ fontSize: "2rem", fontWeight: 700, color }}>
                            <AnimatedCounter value={value} />
                        </div>
                    </div>
                );
            })}

            <div
                className="card"
                style={{
                    background: totalVulns === 0
                        ? "linear-gradient(135deg, #10b98115 0%, #10b98105 100%)"
                        : "linear-gradient(135deg, #6b728015 0%, #6b728005 100%)",
                    borderLeft: `4px solid ${totalVulns === 0 ? "#10b981" : "#6b7280"}`,
                    padding: "1.25rem",
                }}
            >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                    <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase" }}>
                        Total
                    </span>
                    <Shield size={20} color={totalVulns === 0 ? "#10b981" : "#6b7280"} />
                </div>
                <div style={{ fontSize: "2rem", fontWeight: 700, color: totalVulns === 0 ? "#10b981" : "#6b7280" }}>
                    <AnimatedCounter value={summary.NONE || 0} />
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-tertiary)", marginTop: "0.25rem" }}>
                    Dependencies scanned
                </div>
            </div>
        </div>
    );
}
