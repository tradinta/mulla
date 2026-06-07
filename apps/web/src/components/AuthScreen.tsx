"use client";

import React, { useState } from "react";
import { authClient } from "@/lib/auth-client";

interface AuthScreenProps {
  onAuthSuccess: () => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  loadingText: string;
  setLoadingText: (text: string) => void;
}

export function AuthScreen({
  onAuthSuccess,
  isLoading,
  setIsLoading,
  loadingText,
  setLoadingText,
}: AuthScreenProps) {
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [authError, setAuthError] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authUsername, setAuthUsername] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setIsLoading(true);
    setLoadingText("Signing in...");
    try {
      const { error } = await authClient.signIn.email({
        email: authEmail,
        password: authPassword,
      });

      if (error) {
        setAuthError(error.message || "Invalid email or password");
      } else {
        onAuthSuccess();
        setAuthEmail("");
        setAuthPassword("");
      }
    } catch (err: any) {
      setAuthError(err.message || "An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    if (!authUsername.trim()) {
      setAuthError("Username is required");
      return;
    }
    setIsLoading(true);
    setLoadingText("Setting up...");
    try {
      const { error } = await authClient.signUp.email({
        email: authEmail,
        password: authPassword,
        name: authName,
        username: authUsername.toLowerCase().trim(),
      });

      if (error) {
        setAuthError(error.message || "Failed to create account");
      } else {
        onAuthSuccess();
        setAuthEmail("");
        setAuthPassword("");
        setAuthName("");
        setAuthUsername("");
      }
    } catch (err: any) {
      setAuthError(err.message || "An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", padding: "24px", background: "var(--bg-0)" }}>
      <div className="link-card-form" style={{ width: "100%", maxWidth: "400px", border: "1px solid var(--border)", padding: "32px 24px", borderRadius: "1px" }}>
        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <h1 className="logo-text" style={{ fontSize: "32px", letterSpacing: "-1.5px", margin: 0 }}>Mulla</h1>
          <p style={{ color: "var(--text-2)", fontSize: "11px", marginTop: "4px" }}>Sovereign Dual Currency Wallet</p>
        </div>

        <div style={{ display: "flex", gap: "4px", marginBottom: "20px", background: "var(--bg-0)", padding: "2px" }}>
          <button
            onClick={() => { setAuthMode("login"); setAuthError(""); }}
            className={`filter-chip ${authMode === "login" ? "active" : ""}`}
            style={{ flex: 1, height: "36px", border: "none", fontSize: "12px", cursor: "pointer", borderRadius: "1px" }}
          >
            Sign In
          </button>
          <button
            onClick={() => { setAuthMode("signup"); setAuthError(""); }}
            className={`filter-chip ${authMode === "signup" ? "active" : ""}`}
            style={{ flex: 1, height: "36px", border: "none", fontSize: "12px", cursor: "pointer", borderRadius: "1px" }}
          >
            Register
          </button>
        </div>

        {authError && (
          <div style={{ color: "var(--red)", backgroundColor: "rgba(239,68,68,0.08)", padding: "10px", fontSize: "11px", marginBottom: "16px", border: "1px solid rgba(255,59,48,0.2)", borderRadius: "1px" }}>
            {authError}
          </div>
        )}

        {authMode === "login" ? (
          <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div className="input-field-group">
              <span className="input-label">Email</span>
              <input
                type="email"
                required
                placeholder="you@domain.com"
                className="text-input-box"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
              />
            </div>

            <div className="input-field-group">
              <span className="input-label">Password</span>
              <input
                type="password"
                required
                placeholder="••••••••"
                className="text-input-box"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="sheet-btn primary" style={{ width: "100%", marginTop: "12px", borderRadius: "1px" }}>
              Sign In
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignup} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div className="input-field-group">
              <span className="input-label">Full Name</span>
              <input
                type="text"
                required
                placeholder="Alex Mercer"
                className="text-input-box"
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
              />
            </div>

            <div className="input-field-group">
              <span className="input-label">Username</span>
              <input
                type="text"
                required
                placeholder="alex"
                className="text-input-box"
                value={authUsername}
                onChange={(e) => setAuthUsername(e.target.value)}
              />
              <span style={{ fontSize: "9px", color: "var(--text-2)", marginTop: "2px" }}>
                Unique handle to transfer and receive funds.
              </span>
            </div>

            <div className="input-field-group">
              <span className="input-label">Email</span>
              <input
                type="email"
                required
                placeholder="you@domain.com"
                className="text-input-box"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
              />
            </div>

            <div className="input-field-group">
              <span className="input-label">Password</span>
              <input
                type="password"
                required
                placeholder="Min. 8 characters"
                className="text-input-box"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="sheet-btn primary" style={{ width: "100%", marginTop: "12px", borderRadius: "1px" }}>
              Create Account
            </button>
          </form>
        )}
      </div>

      {isLoading && (
        <div className="loading-overlay">
          <div className="spinner"></div>
          <span className="loading-text">{loadingText}</span>
        </div>
      )}
    </div>
  );
}
