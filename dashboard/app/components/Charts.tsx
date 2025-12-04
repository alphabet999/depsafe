"use client";

import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";

interface ChartsProps {
    summary: { [key: string]: number };
    results: any[];
}

const SEVERITY_COLORS = {
    CRITICAL: "#dc2626",
    HIGH: "#ea580c",
    MEDIUM: "#f59e0b",
    LOW: "#3b82f6",
    NONE: "#6b7280",
};

export function SeverityChart({ summary }: { summary: { [key: string]: number } }) {
    const data = Object.entries(summary)
        .filter(([key]) => key !== "NONE")
        .map(([name, value]) => ({ name, value }));

    if (data.every(d => d.value === 0)) {
        return (
            <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-secondary)" }}>
                <p>No vulnerabilities detected! 🎉</p>
            </div>
        );
    }

    return (
        <ResponsiveContainer width="100%" height={300}>
            <PieChart>
                <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                >
                    {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={SEVERITY_COLORS[entry.name as keyof typeof SEVERITY_COLORS]} />
                    ))}
                </Pie>
                <Tooltip />
                <Legend />
            </PieChart>
        </ResponsiveContainer>
    );
}

export function EcosystemChart({ results }: { results: any[] }) {
    const ecosystemCounts: { [key: string]: number } = {};

    results.forEach(r => {
        const eco = r.ecosystem || "Unknown";
        ecosystemCounts[eco] = (ecosystemCounts[eco] || 0) + 1;
    });

    const data = Object.entries(ecosystemCounts).map(([name, count]) => ({ name, count }));

    if (data.length === 0) {
        return (
            <div style={{ textAlign: "center", padding: "2rem", color: "var(--text-secondary)" }}>
                <p>No dependencies scanned yet</p>
            </div>
        );
    }

    return (
        <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="#2563eb" />
            </BarChart>
        </ResponsiveContainer>
    );
}
