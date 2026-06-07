"use client";

import React, { useState } from "react";

interface ExplorerModalProps {
  onClose: () => void;
}

export function ExplorerModal({ onClose }: ExplorerModalProps) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<any | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResult(null);

    if (!query.trim()) {
      setError("Input a valid transaction identifier");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/explore?txid=${query.trim()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Receipt identifier not found on ledger");
      } else {
        setResult(data.transaction);
      }
    } catch (err: any) {
      setError(err.message || "Failed to search ledger");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sheet-overlay" style={{ zIndex: 9999 }}>
      <div className="sheet-content" style={{ maxWidth: "480px", borderRadius: "var(--radius-lg)", border: "1px solid var(--border)", background: "#ffffff" }}>
        <div className="sheet-header" style={{ marginBottom: "20px" }}>
          <h3 className="sheet-title" style={{ textTransform: "uppercase", fontSize: "11px", letterSpacing: "1px", color: "var(--text-1)" }}>Ledger Block Explorer</h3>
          <button onClick={onClose} className="close-sheet-btn" style={{ borderRadius: "var(--radius-full)" }}>✕</button>
        </div>

        <form onSubmit={handleSearch} style={{ display: "flex", flexDirection: "column", gap: "12px", marginBottom: "16px" }}>
          <div className="search-input-wrapper" style={{ borderRadius: "var(--radius)", border: "1px solid var(--border)", background: "var(--bg-1)" }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter" style={{ color: "var(--text-2)", flexShrink: 0 }}>
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input
              type="text"
              placeholder="Search by Transaction ID..."
              className="search-input"
              style={{ fontSize: "12px" }}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button type="submit" className="sheet-btn primary" style={{ height: "36px", borderRadius: "var(--radius-xl)" }}>
            {loading ? "Searching..." : "Explore Block"}
          </button>
        </form>

        {error && (
          <div style={{ color: "var(--red)", fontSize: "11px", padding: "10px", background: "rgba(192, 57, 43, 0.08)", border: "1px solid rgba(192, 57, 43, 0.15)", borderRadius: "var(--radius-sm)", marginBottom: "12px" }}>
            {error}
          </div>
        )}

        {result && (
          <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ padding: "14px", background: "var(--bg-1)", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "10px", textTransform: "uppercase", color: "var(--text-2)", marginBottom: "10px" }}>
                <span>Transaction Lineage</span>
                <span style={{ color: "var(--green)", fontWeight: "700" }}>Verified Block</span>
              </div>

              {/* Visual arrow lineage */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px dashed var(--border)" }}>
                <div style={{ textAlign: "left" }}>
                  <span style={{ fontSize: "9px", color: "var(--text-2)", display: "block", textTransform: "uppercase" }}>Sender</span>
                  <strong style={{ fontSize: "13px", color: "var(--accent-1)" }}>@{result.senderUsername}</strong>
                </div>
                <div style={{ color: "var(--text-2)" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                    <line x1="5" y1="12" x2="19" y2="12"></line>
                    <polyline points="12 5 19 12 12 19"></polyline>
                  </svg>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span style={{ fontSize: "9px", color: "var(--text-2)", display: "block", textTransform: "uppercase" }}>Receiver</span>
                  <strong style={{ fontSize: "13px", color: "var(--accent-1)" }}>@{result.receiverUsername}</strong>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                  <span style={{ color: "var(--text-2)" }}>Transacted Value</span>
                  <strong style={{ fontFamily: "var(--font-mono)", color: "var(--text-0)" }}>
                    {parseFloat(result.amount).toFixed(2)} {result.currency || "KES"}
                  </strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                  <span style={{ color: "var(--text-2)" }}>Protocol Fee</span>
                  <strong style={{ fontFamily: "var(--font-mono)", color: "var(--text-1)" }}>
                    {parseFloat(result.fee).toFixed(2)} {result.currency || "KES"}
                  </strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                  <span style={{ color: "var(--text-2)" }}>Event Type</span>
                  <strong style={{ color: "var(--blue)" }}>{result.type}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                  <span style={{ color: "var(--text-2)" }}>Timestamp</span>
                  <span>{new Date(result.createdAt).toLocaleString()}</span>
                </div>
                {result.refNumber && (
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                    <span style={{ color: "var(--text-2)" }}>Reference Number</span>
                    <strong style={{ fontFamily: "var(--font-mono)" }}>{result.refNumber}</strong>
                  </div>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: "2px", fontSize: "12px", borderTop: "1px solid var(--border)", paddingTop: "8px", marginTop: "4px" }}>
                  <span style={{ color: "var(--text-2)" }}>TXID Hash</span>
                  <span style={{ fontSize: "10px", fontFamily: "var(--font-mono)", wordBreak: "break-all", color: "var(--text-1)" }}>
                    {result.id}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
