"use client";

import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Shield, Lock, Mail, User, ArrowRight, CheckCircle, Server, Code } from "lucide-react";
import Link from "next/link";

export default function RegisterPage() {
    const { login } = useAuth();
    const [username, setUsername] = useState("");
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError("");

        try {
            const backendUrl = (process.env.NEXT_PUBLIC_API_URL || 'https://localhost:8000').trim();
            const response = await fetch(`${backendUrl}/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username,
                    password,
                    full_name: fullName,
                    email
                }),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.detail || 'Registration failed');
            }

            const data = await response.json();
            await login(data.access_token);
        } catch (err: any) {
            setError(err.message);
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
                    background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)",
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
                {/* Decorative Elements */}
                <div style={{ position: "absolute", top: "10%", right: "-5%", width: "300px", height: "300px", borderRadius: "50%", background: "rgba(56, 189, 248, 0.1)", filter: "blur(80px)" }} />
                <div style={{ position: "absolute", bottom: "10%", left: "-5%", width: "400px", height: "400px", borderRadius: "50%", background: "rgba(168, 85, 247, 0.1)", filter: "blur(80px)" }} />

                <div style={{ position: "relative", zIndex: 10, maxWidth: "600px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginBottom: "2rem" }}>
                        <div style={{ background: "rgba(255,255,255,0.1)", padding: "0.75rem", borderRadius: "1rem", backdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.1)" }}>
                            <Shield size={40} color="#38bdf8" />
                        </div>
                        <h1 style={{ fontSize: "2.5rem", fontWeight: 800, letterSpacing: "-0.02em" }}>DepSafe</h1>
                    </div>

                    <h2 style={{ fontSize: "3.5rem", fontWeight: 700, lineHeight: "1.1", marginBottom: "1.5rem" }}>
                        Start scanning <br />
                        <span style={{ color: "#38bdf8" }}>in seconds.</span>
                    </h2>

                    <p style={{ fontSize: "1.25rem", opacity: 0.8, marginBottom: "3rem", lineHeight: "1.6" }}>
                        Create your free account today and get instant visibility into your project's security posture. No credit card required.
                    </p>

                    <div style={{ display: "grid", gap: "1.5rem" }}>
                        {[
                            { icon: Code, text: "Scan unlimited repositories" },
                            { icon: Server, text: "Enterprise-grade infrastructure" },
                            { icon: CheckCircle, text: "Detailed remediation reports" },
                        ].map((item, i) => (
                            <div key={i} style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
                                <div style={{ background: "rgba(56, 189, 248, 0.1)", padding: "0.5rem", borderRadius: "50%", color: "#38bdf8" }}>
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

            {/* Right Side - Register Form */}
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
                    <div style={{ marginBottom: "2.5rem" }}>
                        <h2 style={{ fontSize: "2rem", fontWeight: 700, marginBottom: "0.5rem", color: "var(--text-primary)" }}>Create an account</h2>
                        <p style={{ color: "var(--text-secondary)" }}>
                            Already have an account?{" "}
                            <Link href="/login" style={{ color: "var(--primary)", fontWeight: 600, textDecoration: "none" }}>
                                Log in
                            </Link>
                        </p>
                    </div>

                    {error && (
                        <div style={{ marginBottom: "1rem", padding: "0.75rem", background: "#fee2e2", border: "1px solid #fecaca", color: "#dc2626", borderRadius: "0.5rem", fontSize: "0.875rem", textAlign: "center" }}>
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} autoComplete="off" style={{ display: "grid", gap: "1.5rem" }}>
                        <div>
                            <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)" }}>
                                Username
                            </label>
                            <div style={{ position: "relative" }}>
                                <User size={20} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-tertiary)" }} />
                                <input
                                    type="text"
                                    autoComplete="off"
                                    data-lpignore="true"
                                    name="register_username"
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
                            <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)" }}>
                                Full Name
                            </label>
                            <div style={{ position: "relative" }}>
                                <User size={20} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-tertiary)" }} />
                                <input
                                    type="text"
                                    autoComplete="off"
                                    data-lpignore="true"
                                    name="register_fullname"
                                    required
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    placeholder="John Doe"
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
                            <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)" }}>
                                Email Address
                            </label>
                            <div style={{ position: "relative" }}>
                                <Mail size={20} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-tertiary)" }} />
                                <input
                                    type="email"
                                    autoComplete="off"
                                    data-lpignore="true"
                                    name="register_email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="name@company.com"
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
                            <label style={{ display: "block", marginBottom: "0.5rem", fontWeight: 600, fontSize: "0.875rem", color: "var(--text-primary)" }}>
                                Password
                            </label>
                            <div style={{ position: "relative" }}>
                                <Lock size={20} style={{ position: "absolute", left: "1rem", top: "50%", transform: "translateY(-50%)", color: "var(--text-tertiary)" }} />
                                <input
                                    type="password"
                                    autoComplete="new-password"
                                    data-lpignore="true"
                                    name="register_password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Create a password"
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
                            <p style={{ fontSize: "0.75rem", color: "var(--text-tertiary)", marginTop: "0.5rem" }}>
                                Must be at least 8 characters long.
                            </p>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            style={{
                                width: "100%",
                                padding: "1rem",
                                borderRadius: "0.75rem",
                                background: "linear-gradient(to right, #0f172a, #334155)",
                                color: "white",
                                fontSize: "1rem",
                                fontWeight: 600,
                                border: "none",
                                cursor: loading ? "not-allowed" : "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "0.5rem",
                                boxShadow: "0 4px 12px rgba(15, 23, 42, 0.2)",
                                transition: "transform 0.1s",
                            }}
                            className="hover:opacity-90 active:scale-[0.98]"
                        >
                            {loading ? "Creating account..." : "Create account"}
                            {!loading && <ArrowRight size={20} />}
                        </button>
                    </form>

                    <p style={{ fontSize: "0.875rem", color: "var(--text-tertiary)", textAlign: "center", marginTop: "2rem" }}>
                        By clicking "Create account", you agree to our <a href="#" style={{ color: "var(--text-primary)", textDecoration: "underline" }}>Terms of Service</a> and <a href="#" style={{ color: "var(--text-primary)", textDecoration: "underline" }}>Privacy Policy</a>.
                    </p>
                </div>
            </div>
        </div>
    );
}
