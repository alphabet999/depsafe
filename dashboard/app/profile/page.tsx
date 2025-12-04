"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useRouter } from "next/navigation";
import { Shield, User, Mail, Save, ArrowLeft, Lock } from "lucide-react";
import UserProfileDropdown from "../components/UserProfileDropdown";
import Link from "next/link";

export default function ProfilePage() {
    const { user, isAuthenticated, loading: authLoading } = useAuth();
    const router = useRouter();
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [oldPassword, setOldPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.push("/login");
        }
    }, [authLoading, isAuthenticated, router]);

    useEffect(() => {
        if (user) {
            setFullName(user.full_name || "");
            setEmail(user.email || "");
        }
    }, [user]);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        if (params.get('mustChangePassword') === 'true') {
            alert('⚠️ You must change your password before continuing. This is your first login with the default password.');
        }
    }, []);

    const getInitials = (fullName: string, username: string) => {
        if (fullName && fullName.trim()) {
            const names = fullName.trim().split(' ');
            if (names.length >= 2) {
                // First and last name initials
                return (names[0].charAt(0) + names[names.length - 1].charAt(0)).toUpperCase();
            } else if (names.length === 1) {
                // Single name, use first two characters
                return names[0].substring(0, 2).toUpperCase();
            }
        }
        // Fallback to username if no full name
        if (username.length >= 2) {
            return username.substring(0, 2).toUpperCase();
        }
        return username.charAt(0).toUpperCase();
    };

    const handleProfileSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setSuccess("");
        setError("");

        try {
            const backendUrl = (process.env.NEXT_PUBLIC_API_URL || 'https://localhost:8000').trim();
            const response = await fetch(`${backendUrl}/users/me`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify({
                    full_name: fullName,
                    email: email,
                }),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.detail || 'Update failed');
            }

            setSuccess("Profile updated successfully!");
            setTimeout(() => setSuccess(""), 3000);
        } catch (err: any) {
            setError(err.message || "Failed to update profile");
        } finally {
            setLoading(false);
        }
    };

    const handlePasswordSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setSuccess("");
        setError("");

        if (newPassword !== confirmPassword) {
            setError("New passwords do not match");
            setLoading(false);
            return;
        }

        try {
            const backendUrl = (process.env.NEXT_PUBLIC_API_URL || 'https://localhost:8000').trim();
            const response = await fetch(`${backendUrl}/users/me/password`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`,
                },
                body: JSON.stringify({
                    old_password: oldPassword,
                    new_password: newPassword,
                }),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.detail || 'Password change failed');
            }

            setSuccess("Password changed successfully!");
            setOldPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setTimeout(() => setSuccess(""), 3000);
        } catch (err: any) {
            setError(err.message || "Failed to change password");
        } finally {
            setLoading(false);
        }
    };

    if (authLoading || !user) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                Loading...
            </div>
        );
    }

    return (
        <div style={{ minHeight: "100vh", background: "var(--bg-secondary)" }}>
            {/* Header */}
            <header
                style={{
                    background: "var(--gradient-primary)",
                    color: "white",
                    padding: "2rem",
                    boxShadow: "var(--shadow-lg)",
                }}
            >
                <div
                    style={{
                        margin: "0 auto",
                        padding: "0 2rem",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                    }}
                >
                    <div>
                        <h1
                            style={{
                                fontSize: "2.5rem",
                                fontWeight: 800,
                                display: "flex",
                                alignItems: "center",
                                gap: "0.75rem",
                                marginBottom: "0.5rem",
                            }}
                        >
                            <Shield size={40} />
                            DepSafe
                        </h1>
                        <p style={{ fontSize: "1.125rem", opacity: 0.9 }}>
                            Multi-platform dependency vulnerability scanner
                        </p>
                    </div>
                    <UserProfileDropdown />
                </div>
            </header>

            {/* Main Content */}
            <main style={{ flex: 1, padding: "2rem" }}>
                <div style={{ width: "70%", margin: "0 auto" }}>
                    {/* Back to Dashboard Link */}
                    <Link
                        href="/dashboard"
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.5rem",
                            color: "var(--text-secondary)",
                            textDecoration: "none",
                            marginBottom: "2rem",
                            fontSize: "0.875rem",
                            fontWeight: 500,
                        }}
                        className="hover:text-blue-600"
                    >
                        <ArrowLeft size={16} />
                        Back to Dashboard
                    </Link>

                    {/* Profile Card */}
                    <div className="card" style={{ padding: "3rem" }}>
                        <div style={{ textAlign: "center", marginBottom: "2.5rem" }}>
                            {/* User Avatar */}
                            <div
                                style={{
                                    width: "100px",
                                    height: "100px",
                                    borderRadius: "50%",
                                    background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                                    margin: "0 auto 1.5rem",
                                    fontSize: "2.5rem",
                                    fontWeight: 700,
                                    color: "white",
                                    boxShadow: "0 10px 25px rgba(102, 126, 234, 0.3)",
                                    lineHeight: "100px",
                                    textAlign: "center",
                                }}
                            >
                                {getInitials(user.full_name || "", user.username)}
                            </div>

                            <h2 style={{ fontSize: "1.875rem", fontWeight: 700, marginBottom: "0.5rem", color: "var(--text-primary)" }}>
                                Edit Profile
                            </h2>
                            <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem" }}>
                                Username: <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>@{user.username}</span>
                            </p>
                        </div>

                        {/* Success Message */}
                        {success && (
                            <div style={{
                                marginBottom: "1.5rem",
                                padding: "0.75rem 1rem",
                                background: "#d1fae5",
                                border: "1px solid #6ee7b7",
                                color: "#065f46",
                                borderRadius: "0.5rem",
                                fontSize: "0.875rem",
                                textAlign: "center",
                                fontWeight: 500,
                            }}>
                                ✓ {success}
                            </div>
                        )}

                        {/* Error Message */}
                        {error && (
                            <div style={{
                                marginBottom: "1.5rem",
                                padding: "0.75rem 1rem",
                                background: "#fee2e2",
                                border: "1px solid #fecaca",
                                color: "#dc2626",
                                borderRadius: "0.5rem",
                                fontSize: "0.875rem",
                                textAlign: "center",
                                fontWeight: 500,
                            }}>
                                {error}
                            </div>
                        )}

                        {/* Profile Information Form */}
                        <form onSubmit={handleProfileSubmit} style={{ marginBottom: "2.5rem" }}>
                            <h3 style={{ fontSize: "1.25rem", fontWeight: 600, marginBottom: "1.5rem", color: "var(--text-primary)" }}>
                                Profile Information
                            </h3>
                            <div style={{ display: "grid", gap: "1.5rem" }}>
                                <div>
                                    <label style={{
                                        display: "block",
                                        marginBottom: "0.5rem",
                                        fontWeight: 600,
                                        fontSize: "0.875rem",
                                        color: "var(--text-primary)"
                                    }}>
                                        Full Name
                                    </label>
                                    <div style={{ position: "relative" }}>
                                        <User size={20} style={{
                                            position: "absolute",
                                            left: "1rem",
                                            top: "50%",
                                            transform: "translateY(-50%)",
                                            color: "var(--text-tertiary)"
                                        }} />
                                        <input
                                            type="text"
                                            value={fullName}
                                            onChange={(e) => setFullName(e.target.value)}
                                            placeholder="Enter your full name"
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
                                    <label style={{
                                        display: "block",
                                        marginBottom: "0.5rem",
                                        fontWeight: 600,
                                        fontSize: "0.875rem",
                                        color: "var(--text-primary)"
                                    }}>
                                        Email Address
                                    </label>
                                    <div style={{ position: "relative" }}>
                                        <Mail size={20} style={{
                                            position: "absolute",
                                            left: "1rem",
                                            top: "50%",
                                            transform: "translateY(-50%)",
                                            color: "var(--text-tertiary)"
                                        }} />
                                        <input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="Enter your email"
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
                                        marginTop: "0.5rem",
                                        width: "100%",
                                        padding: "1rem",
                                        borderRadius: "0.75rem",
                                        background: "linear-gradient(to right, #667eea, #764ba2)",
                                        color: "white",
                                        fontSize: "1rem",
                                        fontWeight: 600,
                                        border: "none",
                                        cursor: loading ? "not-allowed" : "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: "0.5rem",
                                        boxShadow: "0 4px 12px rgba(102, 126, 234, 0.3)",
                                        transition: "transform 0.1s, opacity 0.2s",
                                        opacity: loading ? 0.7 : 1,
                                    }}
                                    className="hover:opacity-90 active:scale-[0.98]"
                                >
                                    {loading ? (
                                        "Saving..."
                                    ) : (
                                        <>
                                            <Save size={20} />
                                            Save Profile
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>

                        {/* Divider */}
                        <div style={{ borderTop: "1px solid var(--border-color)", marginBottom: "2.5rem" }}></div>

                        {/* Change Password Form */}
                        <form onSubmit={handlePasswordSubmit}>
                            <h3 style={{ fontSize: "1.25rem", fontWeight: 600, marginBottom: "1.5rem", color: "var(--text-primary)" }}>
                                Change Password
                            </h3>
                            <div style={{ display: "grid", gap: "1.5rem" }}>
                                <div>
                                    <label style={{
                                        display: "block",
                                        marginBottom: "0.5rem",
                                        fontWeight: 600,
                                        fontSize: "0.875rem",
                                        color: "var(--text-primary)"
                                    }}>
                                        Current Password
                                    </label>
                                    <div style={{ position: "relative" }}>
                                        <Lock size={20} style={{
                                            position: "absolute",
                                            left: "1rem",
                                            top: "50%",
                                            transform: "translateY(-50%)",
                                            color: "var(--text-tertiary)"
                                        }} />
                                        <input
                                            type="password"
                                            value={oldPassword}
                                            onChange={(e) => setOldPassword(e.target.value)}
                                            placeholder="Enter current password"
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
                                    <label style={{
                                        display: "block",
                                        marginBottom: "0.5rem",
                                        fontWeight: 600,
                                        fontSize: "0.875rem",
                                        color: "var(--text-primary)"
                                    }}>
                                        New Password
                                    </label>
                                    <div style={{ position: "relative" }}>
                                        <Lock size={20} style={{
                                            position: "absolute",
                                            left: "1rem",
                                            top: "50%",
                                            transform: "translateY(-50%)",
                                            color: "var(--text-tertiary)"
                                        }} />
                                        <input
                                            type="password"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder="Enter new password"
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
                                    <label style={{
                                        display: "block",
                                        marginBottom: "0.5rem",
                                        fontWeight: 600,
                                        fontSize: "0.875rem",
                                        color: "var(--text-primary)"
                                    }}>
                                        Confirm New Password
                                    </label>
                                    <div style={{ position: "relative" }}>
                                        <Lock size={20} style={{
                                            position: "absolute",
                                            left: "1rem",
                                            top: "50%",
                                            transform: "translateY(-50%)",
                                            color: "var(--text-tertiary)"
                                        }} />
                                        <input
                                            type="password"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="Confirm new password"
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
                                        marginTop: "0.5rem",
                                        width: "100%",
                                        padding: "1rem",
                                        borderRadius: "0.75rem",
                                        background: "linear-gradient(to right, #f59e0b, #ef4444)",
                                        color: "white",
                                        fontSize: "1rem",
                                        fontWeight: 600,
                                        border: "none",
                                        cursor: loading ? "not-allowed" : "pointer",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: "0.5rem",
                                        boxShadow: "0 4px 12px rgba(239, 68, 68, 0.3)",
                                        transition: "transform 0.1s, opacity 0.2s",
                                        opacity: loading ? 0.7 : 1,
                                    }}
                                    className="hover:opacity-90 active:scale-[0.98]"
                                >
                                    {loading ? (
                                        "Changing..."
                                    ) : (
                                        <>
                                            <Lock size={20} />
                                            Change Password
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div >
            </main >

            {/* Footer */}
            < footer
                style={{
                    background: "var(--bg-primary)",
                    borderTop: "1px solid var(--border-color)",
                    padding: "2rem",
                    textAlign: "center",
                    color: "var(--text-tertiary)",
                    fontSize: "0.875rem",
                }
                }
            >
                <p>DepSafe v0.3.0 • Powered by OSV.dev</p>
            </footer >
        </div >
    );
}
