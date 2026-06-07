"use client";

import React, { useState } from "react";

interface ConfigurationPanelProps {
  user: {
    name: string;
    username: string;
    email: string;
    isSuspended: boolean;
    role: string;
  };
  dailyLimit: number;
  setDailyLimit: (limit: number) => void;
  avatarInputRef: React.RefObject<HTMLInputElement | null>;
  onAvatarUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onLogout: () => void;
  showToast: (message: string, type: "success" | "error" | "info") => void;
  triggerConfirm: (config: { title: string; desc: string; onConfirm: () => void }) => void;
}

export function ConfigurationPanel({
  user,
  dailyLimit,
  setDailyLimit,
  avatarInputRef,
  onAvatarUpload,
  onLogout,
  showToast,
  triggerConfirm,
}: ConfigurationPanelProps) {
  const [limitInput, setLimitInput] = useState(dailyLimit.toString());

  const handleUpdateLimit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(limitInput);
    if (isNaN(parsed) || parsed <= 0) {
      showToast("Please enter a valid positive number", "error");
      return;
    }

    triggerConfirm({
      title: "Confirm Limit Update",
      desc: `Are you sure you want to change your daily spending limit to ${parsed.toFixed(2)} KES?`,
      onConfirm: () => {
        setDailyLimit(parsed);
        localStorage.setItem("mulla_daily_limit", parsed.toString());
        showToast("Daily spending limit updated successfully", "success");
      },
    });
  };

  const handleLogoutWithConfirm = () => {
    triggerConfirm({
      title: "Confirm Sign Out",
      desc: "Are you sure you want to terminate your sovereign session?",
      onConfirm: onLogout,
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px", width: "100%" }}>
      
      {/* Profile settings */}
      <div className="link-card-form">
        <h4 className="form-title" style={{ margin: "0 0 16px 0", textTransform: "uppercase", fontSize: "11px", letterSpacing: "1px", color: "var(--text-1)" }}>Profile Settings</h4>
        
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div>
            <span style={{ fontSize: "11px", color: "var(--text-2)", textTransform: "uppercase" }}>Full Name</span>
            <div style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-0)" }}>{user.name}</div>
          </div>
          <div>
            <span style={{ fontSize: "11px", color: "var(--text-2)", textTransform: "uppercase" }}>Handle</span>
            <div style={{ fontSize: "14px", fontWeight: "600", color: "var(--accent-1)" }}>@{user.username}</div>
          </div>
          <div>
            <span style={{ fontSize: "11px", color: "var(--text-2)", textTransform: "uppercase" }}>Email Address</span>
            <div style={{ fontSize: "14px", fontWeight: "600", color: "var(--text-1)" }}>{user.email}</div>
          </div>
          <div>
            <span style={{ fontSize: "11px", color: "var(--text-2)", textTransform: "uppercase" }}>Account Status</span>
            <div style={{ marginTop: "4px" }}>
              {user.isSuspended ? (
                <span style={{ color: "var(--red)", fontSize: "10px", background: "rgba(192, 57, 43, 0.08)", border: "1px solid rgba(192, 57, 43, 0.15)", padding: "4px 10px", borderRadius: "var(--radius-xl)", fontWeight: "700", textTransform: "uppercase" }}>
                  Suspended
                </span>
              ) : (
                <span style={{ color: "var(--green)", fontSize: "10px", background: "rgba(0, 81, 39, 0.08)", border: "1px solid rgba(0, 81, 39, 0.15)", padding: "4px 10px", borderRadius: "var(--radius-xl)", fontWeight: "700", textTransform: "uppercase" }}>
                  Active
                </span>
              )}
            </div>
          </div>

          <div style={{ borderTop: "1px solid var(--border)", paddingTop: "14px", marginTop: "4px" }}>
            <label className="input-label" style={{ display: "block", marginBottom: "8px", fontSize: "11px", textTransform: "uppercase", color: "var(--text-2)" }}>Upload Avatar</label>
            <input
              type="file"
              ref={avatarInputRef}
              onChange={onAvatarUpload}
              accept="image/*"
              style={{ display: "none" }}
            />
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="sheet-btn secondary"
              style={{ width: "100%", height: "38px", fontSize: "12px", borderRadius: "var(--radius-xl)" }}
            >
              Choose Image File
            </button>
          </div>
        </div>
      </div>

      {/* Daily limit settings */}
      <div className="link-card-form">
        <h4 className="form-title" style={{ margin: "0 0 16px 0", textTransform: "uppercase", fontSize: "11px", letterSpacing: "1px", color: "var(--text-1)" }}>Controls & Limits</h4>

        <form onSubmit={handleUpdateLimit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div className="input-field-group">
            <label className="input-label" style={{ fontSize: "11px", textTransform: "uppercase", color: "var(--text-2)" }}>Daily Spending Limit (KES Equivalent)</label>
            <input
              type="number"
              className="text-input-box"
              value={limitInput}
              style={{ borderRadius: "var(--radius)" }}
              onChange={(e) => setLimitInput(e.target.value)}
            />
            <span style={{ fontSize: "10px", color: "var(--text-2)", marginTop: "4px" }}>
              Restricts maximum daily volume for outbound transactions.
            </span>
          </div>

          <button type="submit" className="sheet-btn primary" style={{ height: "38px", borderRadius: "var(--radius-xl)" }}>
            Apply Limit Update
          </button>
        </form>
      </div>

      {/* Administrative and Session Controls */}
      <div className="link-card-form" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
        <h4 className="form-title" style={{ margin: "0 0 8px 0", textTransform: "uppercase", fontSize: "11px", letterSpacing: "1px", color: "var(--text-1)" }}>Account Session</h4>

        {user.role === "admin" && (
          <a
            href="http://localhost:3003"
            className="sheet-btn secondary"
            style={{ 
              display: "flex", 
              textDecoration: "none", 
              alignItems: "center", 
              justifyContent: "center", 
              fontSize: "12px", 
              height: "38px", 
              borderRadius: "var(--radius-xl)",
              background: "var(--accent-wash)",
              borderColor: "var(--border)"
            }}
          >
            Sovereign Administrator Panel
          </a>
        )}

        <button
          onClick={handleLogoutWithConfirm}
          className="sheet-btn secondary"
          style={{ width: "100%", fontSize: "12px", height: "38px", borderRadius: "var(--radius-xl)" }}
        >
          Sign Out
        </button>
      </div>

    </div>
  );
}
