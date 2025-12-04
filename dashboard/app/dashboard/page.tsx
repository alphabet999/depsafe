"use client";

import React, { useState, useEffect } from "react";
import {
  Shield,
  Search,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  FileText,
  Download,
  Trash2,
  ExternalLink,
  Github,
  Gitlab,
  Box,
  Moon,
  Sun,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { format } from "date-fns";
import ScanSummaryCards from "../components/ScanSummaryCards";
import UserProfileDropdown from "../components/UserProfileDropdown";
import { SeverityChart, EcosystemChart } from "../components/Charts";
import ResultsTable from "../components/ResultsTable";
import ExportButtons from "../components/ExportButtons";
import ScanHistory from "../components/ScanHistory";
import { useAuth } from "../context/AuthContext";
import { useRouter } from "next/navigation";
import LiveLog from "../components/LiveLog";

type Provider = "github" | "gitlab" | "bitbucket";

import { useTheme } from "../context/ThemeContext";

export default function HomePage() {
  const [provider, setProvider] = useState<Provider>("github");
  const [repoUrl, setRepoUrl] = useState("");
  const [token, setToken] = useState("");        // repo access token / PAT / app password
  const [username, setUsername] = useState("");  // for Bitbucket
  const [depsJson, setDepsJson] = useState("");
  const [result, setResult] = useState<any | null>(null);
  const [loading, setLoading] = useState(false);

  const { darkMode, toggleTheme } = useTheme();

  const [progress, setProgress] = useState(0);
  const [progressMessage, setProgressMessage] = useState("");
  const [progressColor, setProgressColor] = useState("#007bff");
  const [historyRefreshTrigger, setHistoryRefreshTrigger] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);

  // 🔐 Auth token for backend (NOT GitHub PAT)
  const { token: authToken, isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();

  const backendBase = (process.env.NEXT_PUBLIC_API_URL || "https://localhost:8000").trim();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push("/login");
    }
  }, [authLoading, isAuthenticated, router]);

  // Load stored GitHub PAT when provider is GitHub
  useEffect(() => {
    if (provider === "github") {
      const storedPat = localStorage.getItem("github_pat");
      if (storedPat) {
        setToken(storedPat);
      }
    } else {
      setToken(""); // Clear token input when switching providers
    }
  }, [provider]);

  // Removed local toggleDarkMode function as we use toggleTheme from context

  // 🔌 SSE progress listener (optional if you implement /progress/stream/{job_id} later)
  const listenToProgress = (jobId: string) => {
    let eventSource: EventSource | null = null;
    let retryCount = 0;
    let retryTimeout: any = null;

    const connect = () => {
      eventSource = new EventSource(`${backendBase}/progress/stream/${jobId}`);

      eventSource.onopen = () => {
        console.log("✅ Connected to progress stream");
        retryCount = 0;
      };

      eventSource.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          const prog = data.progress ?? 0;
          const msg = data.message ?? "";

          setProgress(prog);
          setProgressMessage(msg);

          if (msg) {
            setLogs((prev) => [...prev, `[${prog}%] ${msg}`]);
          }

          if (data.error) {
            setProgressColor("#dc3545");
          } else if (prog >= 100) {
            setProgressColor("#28a745");
          } else {
            setProgressColor("#007bff");
          }
        } catch (err) {
          console.error("SSE parse error:", err);
        }
      };

      eventSource.onerror = (err) => {
        console.warn("⚠️ Progress stream lost. Retrying...", err);
        eventSource?.close();
        const delay = Math.min(1000 * 2 ** retryCount, 10000);
        retryCount++;
        retryTimeout = window.setTimeout(connect, delay);
      };
    };

    connect();

    return {
      close: () => {
        eventSource?.close();
        if (retryTimeout) window.clearTimeout(retryTimeout);
      },
    };
  };

  const scanRepo = async () => {
    if (!repoUrl) {
      alert("Please enter a repository URL");
      return;
    }

    const jobId = "job_" + Date.now();
    // If you haven't implemented SSE backend yet, comment this out:
    const progressStream = listenToProgress(jobId);

    setLoading(true);
    setProgress(5);
    setProgressColor("#007bff");
    setProgressMessage("Initializing scan...");
    setLogs([]);

    try {
      // Use UI token directly
      let effectiveToken = token;

      const body: any = { provider, repo_url: repoUrl || "" };
      if (effectiveToken) body.token = effectiveToken;
      if (provider === "bitbucket" && username && effectiveToken) {
        body.username = username;
      }

      // Simulate some progress locally while backend works
      setProgress(20);
      setProgressMessage("Connecting to repository...");

      const res = await fetch(`${backendBase}/scan/repo?job_id=${jobId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`, // ✅ backend auth
        },
        body: JSON.stringify(body),
      });

      setProgress(60);
      setProgressMessage("Parsing manifest files...");

      if (!res.ok) {
        const errText = await res.text();

        // Check for authentication errors (expired token)
        if (res.status === 401) {
          alert("Your session has expired. Please log in again.");
          localStorage.clear();
          router.push("/login");
          return;
        }

        throw new Error(errText || "Repo scan failed");
      }

      setProgress(80);
      setProgressMessage("Checking vulnerabilities...");

      const data = await res.json();

      setProgress(95);
      setProgressMessage("Finalizing results...");

      setResult(data);
      setDepsJson(JSON.stringify(data.dependencies || [], null, 2));

      const savedScanId = await saveScanToHistory(data, "repo");
      console.log("✅ Saved Scan ID:", savedScanId);
      if (savedScanId) {
        setResult((prev: any) => {
          console.log("Updating result with ID:", savedScanId);
          return { ...prev, id: savedScanId };
        });
      }
      setHistoryRefreshTrigger((prev) => prev + 1);

      setProgress(100);
      setProgressColor("#28a745");
      setProgressMessage("Scan complete!");
      setLogs((prev) => [...prev, "[100%] ✅ Repo scan complete"]);
    } catch (err: any) {
      console.error(err);
      setProgress(0);
      setProgressColor("#dc3545");
      setProgressMessage("Scan failed");
      setLogs((prev) => [...prev, `❌ Scan failed: ${err.message}`]);
      alert(err.message || "Repo scan failed");
    } finally {
      // If SSE listener is enabled:
      progressStream.close();
      setTimeout(() => {
        setProgress(0);
        setProgressMessage("");
      }, 2000);
      setLoading(false);
    }
  };

  const scanJson = async () => {
    try {
      setLoading(true);
      setProgress(0);
      setProgressColor("#007bff");
      setProgressMessage("Parsing JSON...");
      setLogs([]);

      const parsed = JSON.parse(depsJson || "[]");

      setProgress(20);
      setProgressMessage("Validating dependencies...");

      await new Promise((resolve) => setTimeout(resolve, 200));
      setProgress(40);
      setProgressMessage("Checking vulnerabilities...");

      const res = await fetch(backendBase + "/scan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`, // ✅ backend auth
        },
        body: JSON.stringify({ dependencies: parsed }),
      });

      setProgress(70);
      setProgressMessage("Processing results...");

      if (!res.ok) {
        const errText = await res.text();

        // Check for authentication errors (expired token)
        if (res.status === 401) {
          alert("Your session has expired. Please log in again.");
          localStorage.clear();
          router.push("/login");
          return;
        }

        throw new Error(errText || "Scan failed");
      }

      setProgress(90);
      setProgressMessage("Finalizing...");

      const data = await res.json();
      setResult(data);

      const savedScanId = await saveScanToHistory(data, "manual");
      if (savedScanId) {
        setResult((prev: any) => ({ ...prev, id: savedScanId }));
      }
      setHistoryRefreshTrigger((prev) => prev + 1);

      setProgress(100);
      setProgressColor("#28a745");
      setProgressMessage("Scan complete!");

      setTimeout(() => {
        setProgress(0);
        setProgressMessage("");
      }, 1000);
    } catch (err: any) {
      console.error(err);
      setProgress(0);
      setProgressColor("#dc3545");
      setProgressMessage("Scan failed");
      alert(err.message || "Invalid JSON or scan error");
    } finally {
      setLoading(false);
    }
  };

  const saveScanToHistory = async (scanData: any, scanType: string) => {
    try {
      const res = await fetch(backendBase + "/history/save", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${authToken}`, // ✅ backend auth
        },
        body: JSON.stringify({
          repo_url: scanType === "repo" ? repoUrl : null,
          provider: scanType === "repo" ? provider : null,
          scan_type: scanType,
          total_dependencies:
            scanData.dependencies?.length || scanData.results?.length || 0,
          summary: scanData.summary,
          results: scanData.results,
          metadata: { timestamp: new Date().toISOString() },
        }),
      });

      if (res.ok) {
        const responseData = await res.json();
        console.log("✅ saveScanToHistory response:", responseData);
        return responseData.scan_id;
      } else {
        // Check for authentication errors (expired token)
        if (res.status === 401) {
          alert("Your session has expired. Please log in again.");
          localStorage.clear();
          router.push("/login");
          return null;
        }
        console.error("❌ saveScanToHistory failed:", res.status, res.statusText);
      }
    } catch (error) {
      console.error("Failed to save scan to history:", error);
    }
    return null;
  };

  const loadScanFromHistory = (scan: any) => {
    setResult(scan);
  };

  // 🔐 GitHub PAT stored from token input
  const handleTokenChange = (value: string) => {
    setToken(value);
    if (provider === "github" && value) {
      localStorage.setItem("github_pat", value);
      console.log("🔐 GitHub PAT saved to localStorage.");
    }
  };

  if (authLoading || !isAuthenticated) {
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
            maxWidth: "1400px",
            margin: "0 auto",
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

      {/* Inline Progress Card */}
      {progress > 0 && (
        <div
          style={{
            maxWidth: "1400px",
            margin: "0 auto",
            padding: "1rem 2rem 0",
          }}
        >
          <div className="card" style={{ padding: "1.5rem" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.5rem",
              }}
            >
              <span
                style={{
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  color: progressColor,
                }}
              >
                {progressMessage}
              </span>
              <span
                style={{
                  fontSize: "0.875rem",
                  fontWeight: 700,
                  color: progressColor,
                }}
              >
                {progress}%
              </span>
            </div>
            <div
              style={{
                width: "100%",
                height: "8px",
                background: "var(--bg-tertiary)",
                borderRadius: "999px",
                overflow: "hidden",
              }}
            >
              <div
                className="progress-bar-shimmer"
                style={{
                  width: `${progress}%`,
                  height: "100%",
                  borderRadius: "999px",
                  transition: "width 0.3s ease",
                  background: progressColor,
                }}
              />
            </div>
          </div>
        </div>
      )}

      <main
        style={{
          maxWidth: "1400px",
          margin: "0 auto",
          padding: "2rem",
        }}
      >
        {/* Scan Forms */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
            gap: "1.5rem",
            marginBottom: "2rem",
          }}
        >
          {/* Repository Scan */}
          <section className="card glass">
            <h2
              style={{
                fontSize: "1.25rem",
                fontWeight: 600,
                marginBottom: "1rem",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
              }}
            >
              <Github size={24} />
              Scan Repository
            </h2>
            <form autoComplete="off" onSubmit={(e) => { e.preventDefault(); scanRepo(); }}>
              <div style={{ display: "grid", gap: "0.75rem" }}>
                <div>
                  <label
                    style={{
                      fontSize: "0.875rem",
                      fontWeight: 600,
                      marginBottom: "0.25rem",
                      display: "block",
                    }}
                  >
                    Platform
                  </label>
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value as Provider)}
                    style={{
                      width: "100%",
                      padding: "0.5rem 0.75rem",
                      borderRadius: "var(--border-radius-sm)",
                      border: "1px solid var(--border-color)",
                      fontSize: "0.875rem",
                    }}
                  >
                    <option value="github">GitHub</option>
                    <option value="gitlab">GitLab</option>
                    <option value="bitbucket">Bitbucket</option>
                  </select>
                </div>
                <div>
                  <label
                    style={{
                      fontSize: "0.875rem",
                      fontWeight: 600,
                      marginBottom: "0.25rem",
                      display: "block",
                    }}
                  >
                    Repository URL
                  </label>
                  <input
                    type="url"
                    autoComplete="off"
                    data-lpignore="true"
                    name="repo_url_field"
                    placeholder={
                      provider === "github"
                        ? "https://github.com/user/repo"
                        : provider === "gitlab"
                          ? "https://gitlab.com/user/repo"
                          : "https://bitbucket.org/workspace/repo"
                    }
                    value={repoUrl}
                    onChange={(e) => setRepoUrl(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "0.5rem 0.75rem",
                      borderRadius: "var(--border-radius-sm)",
                      border: "1px solid var(--border-color)",
                      fontSize: "0.875rem",
                    }}
                  />
                </div>
                <div>
                  <label
                    style={{
                      fontSize: "0.875rem",
                      fontWeight: 600,
                      marginBottom: "0.25rem",
                      display: "block",
                    }}
                  >
                    {provider === "bitbucket" ? "App Password" : "Access Token"}{" "}
                    (optional)
                  </label>
                  {provider === "bitbucket" && (
                    <input
                      type="text"
                      autoComplete="off"
                      data-lpignore="true"
                      name="bb_username_field"
                      placeholder="Bitbucket username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "0.5rem 0.75rem",
                        borderRadius: "var(--border-radius-sm)",
                        border: "1px solid var(--border-color)",
                        fontSize: "0.875rem",
                        marginBottom: "0.5rem",
                      }}
                    />
                  )}
                  <input
                    type="password"
                    autoComplete="new-password"
                    data-lpignore="true"
                    name="access_token_field"
                    placeholder={
                      provider === "github"
                        ? "GitHub Personal Access Token"
                        : provider === "gitlab"
                          ? "GitLab Private Token"
                          : "Bitbucket App Password"
                    }
                    value={token}
                    onChange={(e) => handleTokenChange(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "0.5rem 0.75rem",
                      borderRadius: "var(--border-radius-sm)",
                      border: "1px solid var(--border-color)",
                      fontSize: "0.875rem",
                    }}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                style={{
                  marginTop: "1rem",
                  padding: "0.625rem 1.25rem",
                  borderRadius: "var(--border-radius-sm)",
                  border: "none",
                  background: "var(--gradient-primary)",
                  color: "white",
                  fontSize: "0.9375rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  width: "100%",
                }}
              >
                {loading ? "Scanning..." : "Scan Repository"}
              </button>
            </form>
          </section>

          {/* Manual JSON Scan */}
          <section className="card glass">
            <h2
              style={{
                fontSize: "1.25rem",
                fontWeight: 600,
                marginBottom: "1rem",
              }}
            >
              Or Paste Dependencies JSON
            </h2>
            <p
              style={{
                fontSize: "0.8125rem",
                color: "var(--text-secondary)",
                marginBottom: "0.75rem",
              }}
            >
              Format: [&#123; name, version, ecosystem &#125;]
            </p>
            <textarea
              value={depsJson}
              onChange={(e) => setDepsJson(e.target.value)}
              placeholder='[{"name":"requests","version":"2.31.0","ecosystem":"PyPI"}]'
              style={{
                width: "100%",
                minHeight: "200px",
                fontFamily: "monospace",
                fontSize: "0.8125rem",
                padding: "0.75rem",
                borderRadius: "var(--border-radius-sm)",
                border: "1px solid var(--border-color)",
                resize: "vertical",
              }}
            />
            <button
              onClick={scanJson}
              disabled={loading}
              style={{
                marginTop: "1rem",
                padding: "0.625rem 1.25rem",
                borderRadius: "var(--border-radius-sm)",
                border: "none",
                background: "var(--gradient-success)",
                color: "white",
                fontSize: "0.9375rem",
                fontWeight: 600,
                cursor: "pointer",
                width: "100%",
              }}
            >
              {loading ? "Scanning..." : "Scan JSON"}
            </button>
          </section>
        </div>

        {/* Scan History */}
        <div style={{ marginBottom: "2rem" }}>
          <ScanHistory
            onLoadScan={loadScanFromHistory}
            refreshTrigger={historyRefreshTrigger}
          />
        </div>

        {/* Live Logs */}
        {logs.length > 0 && (
          <div style={{ marginBottom: "2rem" }}>
            <h3
              style={{
                fontSize: "1.125rem",
                fontWeight: 600,
                marginBottom: "0.5rem",
              }}
            >
              🧩 Live Progress Log
            </h3>
            <LiveLog logs={logs} />
          </div>
        )}

        {/* Results */}
        {result && (
          <div className="animate-fade-in">
            <div style={{ marginBottom: "1.5rem" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "1rem",
                }}
              >
                <h2 style={{ fontSize: "1.5rem", fontWeight: 700 }}>
                  Scan Results
                </h2>
                <ExportButtons
                  scanId={result.id}
                  summary={result.summary}
                  results={result.results}
                  metadata={{ repo_url: repoUrl, provider }}
                  token={authToken ?? undefined}
                />
              </div>

              <ScanSummaryCards summary={result.summary || {}} />
            </div>

            {/* Charts */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))",
                gap: "1.5rem",
                marginBottom: "2rem",
              }}
            >
              <div className="card">
                <h3
                  style={{
                    fontSize: "1.125rem",
                    fontWeight: 600,
                    marginBottom: "1rem",
                  }}
                >
                  Severity Distribution
                </h3>
                <SeverityChart summary={result.summary || {}} />
              </div>
              <div className="card">
                <h3
                  style={{
                    fontSize: "1.125rem",
                    fontWeight: 600,
                    marginBottom: "1rem",
                  }}
                >
                  Ecosystem Breakdown
                </h3>
                <EcosystemChart results={result.results || []} />
              </div>
            </div>

            {/* Detailed Results Table */}
            <div className="card">
              <h3
                style={{
                  fontSize: "1.25rem",
                  fontWeight: 600,
                  marginBottom: "1rem",
                }}
              >
                Detailed Results
              </h3>
              <ResultsTable results={result.results || []} />
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer
        style={{
          textAlign: "center",
          padding: "2rem",
          color: "var(--text-secondary)",
          fontSize: "0.875rem",
        }}
      >
        <p>DepSafe v0.3.0 • Powered by OSV.dev</p>
      </footer>
    </div>
  );
}
