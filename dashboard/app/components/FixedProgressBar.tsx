"use client";
import React from "react";

interface FixedProgressBarProps {
    progress: number;
    message: string;
    color?: string;
}

export default function FixedProgressBar({
    progress,
    message,
    color = "#007bff",
}: FixedProgressBarProps) {
    if (progress <= 0) return null;

    return (
        <div
            style={{
                position: "fixed",
                bottom: 0,
                left: 0,
                width: "100%",
                background: "#0d0d0d",
                color: "white",
                zIndex: 9999,
                boxShadow: "0 -2px 8px rgba(0,0,0,0.4)",
                borderTop: "1px solid #222",
                transition: "all 0.3s ease",
                fontFamily: "monospace",
            }}
        >
            <div
                style={{
                    height: "6px",
                    background: color,
                    width: `${progress}%`,
                    transition: "width 0.3s ease-in-out",
                }}
            />
            <div
                style={{
                    padding: "8px 14px",
                    fontSize: "0.85rem",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                }}
            >
                <span>{message || "Processing..."}</span>
                <span>{progress}%</span>
            </div>
        </div>
    );
}
