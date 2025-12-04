"use client";
import React, { useEffect, useRef } from "react";

interface LiveLogProps {
    logs: string[];
    color?: string;
}

export default function LiveLog({ logs, color = "#00ffb3" }: LiveLogProps) {
    const endRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [logs]);

    return (
        <div
            style={{
                background: "#000",
                color,
                fontFamily: "monospace",
                fontSize: "0.875rem",
                borderRadius: "8px",
                padding: "1rem",
                height: "200px",
                overflowY: "auto",
                border: "1px solid #222",
                boxShadow: "inset 0 0 10px rgba(0,0,0,0.5)",
                lineHeight: "1.4em",
            }}
        >
            {logs.length === 0 ? (
                <div style={{ opacity: 0.6 }}>Waiting for logs...</div>
            ) : (
                logs.map((log, i) => <div key={i}>{log}</div>)
            )}
            <div ref={endRef} />
        </div>
    );
}
