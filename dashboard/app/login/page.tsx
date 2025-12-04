"use client";

import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Shield, Lock, Mail, ArrowRight, CheckCircle, Zap, Globe } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
    const { login } = useAuth();
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        console.log('🔐 Login form submitted');
        setLoading(true);
        setError("");

        try {
            const formData = new URLSearchParams();
            formData.append('username', username);
            formData.append('password', password);

            const backendUrl = (process.env.NEXT_PUBLIC_API_URL || 'https://localhost:8000').trim();
            console.log('🌐 Backend URL:', backendUrl);
            console.log('📡 Attempting to fetch:', `${backendUrl}/token`);

            const response = await fetch(`${backendUrl}/token`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: formData,
            });

            console.log('📥 Response status:', response.status);

            if (!response.ok) {
                throw new Error('Invalid credentials');
            }

            const data = await response.json();
            await login(data.access_token);
        } catch (err) {
            console.error('❌ Login error:', err);
            setError('Invalid username or password');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ display: "flex", minHeight: "100vh", width: "100%" }}>
            {/* Left Side - Brand Showcase */}
            <div
                style={{
                    flex: "1",
                    background: "linear-gradient(135deg, #1e3a8a 0%, #3b82f6 50%, #06b6d4 100%)",
                    position: "relative",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    padding: "4rem",
                    color: "white",
                    overflow: "hidden",
                }}
                className="hidden md:flex"
            >
                {/* Decorative Circles */}
                <div style={{ position: "absolute", top: "-10%", left: "-10%", width: "400px", height: "400px", borderRadius: "50%", background: "rgba(255,255,255,0.1)", filter: "blur(80px)" }} />
                <div style={{ position: "absolute", bottom: "-10%", right: "-10%", width: "300px", height: "300px", borderRadius: "50%", background: "rgba(255,255,255,0.1)", filter: "blur(60px)" }} />

                <div style={{ position: "relative", zIndex: 10, maxWidth: "600px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
                        <div style={{ background: "rgba(255,255,255,0.2)", padding: "0.75rem", borderRadius: "1rem", backdropFilter: "blur(10px)" }}>
                            <Shield size={40} color="white" />
                        </div>
                        <h1 style={{ fontSize: "2.5rem", fontWeight: 800, letterSpacing: "-0.02em" }}>DepSafe</h1>
                    </div>

                    <h2 style={{ fontSize: "3.5rem", fontWeight: 700, lineHeight: "1.1", marginBottom: "1.5rem" }}>
                        Secure your code <br />
                        <span style={{ color: "#bae6fd" }}>before you ship.</span>
                    </h2>

                    <p style={{ fontSize: "1.25rem", opacity: 0.9, marginBottom: "3rem", lineHeight: "1.6" }}>
                        Join thousands of developers who trust DepSafe to identify and remediate vulnerabilities in their dependencies automatically.
                    </p>

                    <div style={{ display: "grid", gap: "1.5rem" }}>
                        {[
                            { icon: Zap, text: "Real-time vulnerability scanning" },
                            { icon: Globe, text: "Multi-platform support (GitHub, GitLab)" },
                            { icon: CheckCircle, text: "Automated remediation suggestions" },
                        ].map((item, i) => (
                            <div key={i} style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                                <div style={{ background: "rgba(255,255,255,0.15)", padding: "0.5rem", borderRadius: "50%" }}>
                                    <item.icon size={20} />
                                </div>
                                <span style={{ fontSize: "1.1rem", fontWeight: 500 }}>{item.text}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div style={{ marginTop: "auto", paddingTop: "4rem", opacity: 0.8, fontSize: "0.875rem" }}>
                    © 2025 DepSafe. Made with ❤️ by{" "}
                    <a
                        href="https://www.linkedin.com/in/girishameta/"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "white", textDecoration: "underline", fontWeight: 500 }}
                    >
                        Girish Ameta
                    </a>
                    {" & "}
                    <a
                        href="https://www.linkedin.com/in/tarun--joshi/"
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: "white", textDecoration: "underline", fontWeight: 500 }}
                    >
                        Tarun Joshi
                    </a>
                </div>
            </div>

            {/* Right Side - Login Form */}
            <div
                style={{
                    flex: "1",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "2rem",
                    background: "var(--bg-primary)",
                }}
            >
                <div style={{ width: "100%", maxWidth: "480px" }}>
                    <div style={{ marginBottom: "2.5rem", textAlign: "center" }}>
                        <h2 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "0.5rem", color: "var(--text-primary)" }}>Welcome back</h2>
                        <p style={{ color: "var(--text-secondary)" }}>
                            Don't have an account?{" "}
                            <Link href="/register" style={{ color: "var(--primary)", fontWeight: 600, textDecoration: "none" }}>
                                Sign up for free
                            </Link>
                        </p>
                    </div>

                    {error && (
                        <div style={{ marginBottom: "1rem", padding: "0.75rem", background: "#fee2e2", border: "1px solid #fecaca", color: "#dc2626", borderRadius: "0.5rem", fontSize: "0.875rem", textAlign: "center" }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} style={{ display: "grid", gap: "1.5rem" }}>
                        <div>
                            <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)" }}>
                                Username
                            </label>
                            <div style={{ position: "relative" }}>
                                <Mail size={20} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-tertiary)" }} />
                                <input
                                    type="text"
                                    required
                                    value={username}
                                    onChange={(e) => setUsername(e.target.value)}
                                    placeholder="username"
                                    style={{
                                        width: "100%",
                                        padding: "0.875rem 1rem 0.875rem 3rem",
                                        borderRadius: "0.75rem",
                                        border: "1px solid var(--border-color)",
                                        background: "var(--bg-secondary)",
                                        fontSize: "1rem",
                                        transition: "all 0.2s",
                                        outline: "none",
                                    }}
                                    className="focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                            </div>
                        </div>

                        <div>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                                <label style={{ fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)" }}>Password</label>
                                <a href="#" style={{ fontSize: "0.875rem", color: "var(--primary)", fontWeight: 500, textDecoration: "none" }}>Forgot password?</a>
                            </div>
                            <div style={{ position: "relative" }}>
                                <Lock size={20} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-tertiary)" }} />
                                <input
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    style={{
                                        width: "100%",
                                        padding: "0.875rem 1rem 0.875rem 3rem",
                                        borderRadius: "0.75rem",
                                        border: "1px solid var(--border-color)",
                                        background: "var(--bg-secondary)",
                                        fontSize: "1rem",
                                        transition: "all 0.2s",
                                        outline: "none",
                                    }}
                                    className="focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            style={{
                                width: "100%",
                                padding: "1rem",
                                borderRadius: "0.75rem",
                                background: "linear-gradient(to right, #2563eb, #3b82f6)",
                                color: "white",
                                fontSize: "1rem",
                                fontWeight: 600,
                                border: "none",
                                cursor: loading ? "not-allowed" : "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "0.5rem",
                                boxShadow: "0 4px 12px rgba(37, 99, 235, 0.2)",
                                transition: "transform 0.1s",
                            }}
                            className="hover:opacity-90 active:scale-[0.98]"
                        >
                            {loading ? "Signing in..." : "Sign in"}
                            {!loading && <ArrowRight size={20} />}
                        </button>
                    </form>

                    <div style={{ marginTop: "2rem", textAlign: "center" }}>
                        <div style={{ position: "relative", marginBottom: "1.5rem" }}>
                            <div style={{ position: "absolute", inset: "0", display: "flex", alignItems: "center" }}>
                                <div style={{ width: "100%", borderTop: "1px solid var(--border-color)" }}></div>
                            </div>
                            <div style={{ position: "relative", display: "flex", justifyContent: "center" }}>
                                <span style={{ background: "var(--bg-primary)", padding: "0 1rem", color: "var(--text-tertiary)", fontSize: "0.875rem" }}>
                                    Or continue with
                                </span>
                            </div>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                            <button
                                type="button"
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "0.5rem",
                                    padding: "0.75rem",
                                    borderRadius: "0.75rem",
                                    border: "1px solid var(--border-color)",
                                    background: "var(--bg-secondary)",
                                    color: "var(--text-primary)",
                                    fontWeight: 500,
                                    cursor: "pointer",
                                    transition: "background 0.2s",
                                }}
                                className="hover:bg-gray-50 dark:hover:bg-gray-800"
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" /></svg>
                                GitHub
                            </button>
                            <button
                                type="button"
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: "0.5rem",
                                    padding: "0.75rem",
                                    borderRadius: "0.75rem",
                                    border: "1px solid var(--border-color)",
                                    background: "var(--bg-secondary)",
                                    color: "var(--text-primary)",
                                    fontWeight: 500,
                                    cursor: "pointer",
                                    transition: "background 0.2s",
                                }}
                                className="hover:bg-gray-50 dark:hover:bg-gray-800"
                            >
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" /><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" /><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" /><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" /></svg>
                                Google
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
