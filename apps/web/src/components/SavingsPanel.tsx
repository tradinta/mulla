"use client";

import React, { useState } from "react";

interface SavingsPanelProps {
  savingsKES: number;
  balanceKES: number;
  savingsUSD: number;
  balanceUSD: number;
  onSavingsSuccess: () => void;
  setIsLoading: (loading: boolean) => void;
  setLoadingText: (text: string) => void;
  setSuccessData: (data: any) => void;
}

export function SavingsPanel({
  savingsKES,
  balanceKES,
  savingsUSD,
  balanceUSD,
  onSavingsSuccess,
  setIsLoading,
  setLoadingText,
  setSuccessData,
}: SavingsPanelProps) {
  const [currency, setCurrency] = useState<"KES" | "USD">("KES");
  const [actionType, setActionType] = useState<"deposit" | "withdraw">("deposit");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");

  const currentSavings = currency === "USD" ? savingsUSD : savingsKES;
  const currentBalance = currency === "USD" ? balanceUSD : balanceKES;
  const isYieldClaimable = currentSavings > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) {
      setError("Enter a valid amount");
      return;
    }

    if (actionType === "deposit" && currentBalance < amt) {
      setError(`Insufficient liquid ${currency} balance.`);
      return;
    }
    if (actionType === "withdraw" && currentSavings < amt) {
      setError(`Insufficient ${currency} in savings vault.`);
      return;
    }

    setIsLoading(true);
    setLoadingText("Updating vault...");

    try {
      const res = await fetch("/api/savings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: actionType === "deposit" ? "DEPOSIT" : "WITHDRAW",
          amount: amt,
          currency,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Savings vault update failed");
      } else {
        setSuccessData({
          title: actionType === "deposit" ? "Deposited to Vault" : "Withdrawn from Vault",
          desc: actionType === "deposit"
            ? `Deposited ${amt.toFixed(2)} ${currency} to savings.`
            : `Withdrew ${amt.toFixed(2)} ${currency} to liquid balance.`,
          amount: `${amt.toFixed(2)} ${currency}`,
          refId: data.refNumber || data.txid,
        });
        setAmount("");
        onSavingsSuccess();
      }
    } catch (err: any) {
      setError(err.message || "Network error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleClaimYield = async () => {
    if (currentSavings <= 0) return;
    const interestAmt = currentSavings * 0.05; // 5% simulated payout
    setIsLoading(true);
    setLoadingText("Claiming simulated yield...");
    try {
      const res = await fetch("/api/savings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "INTEREST",
          amount: interestAmt,
          currency,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Yield distribution failed");
      } else {
        setSuccessData({
          title: "Yield Distributed",
          desc: `Accrued 5% yield of ${interestAmt.toFixed(2)} ${currency} from central reserve.`,
          amount: `${interestAmt.toFixed(2)} ${currency}`,
          refId: data.refNumber || data.txid,
        });
        onSavingsSuccess();
      }
    } catch (err: any) {
      setError(err.message || "Network error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="link-card-form" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h4 className="form-title" style={{ margin: 0, textTransform: "uppercase", fontSize: "11px", letterSpacing: "1px", color: "var(--text-1)" }}>Savings Vault</h4>
        <span style={{ fontSize: "10px", color: "var(--accent-1)", fontWeight: 700 }}>5% Annual Yield</span>
      </div>

      {error && (
        <div style={{ color: "var(--red)", fontSize: "11px", padding: "6px 8px", background: "rgba(192, 57, 43, 0.08)", border: "1px solid rgba(192, 57, 43, 0.15)", borderRadius: "var(--radius-sm)" }}>
          {error}
        </div>
      )}

      {/* Account Select */}
      <div className="input-field-group">
        <label className="input-label" style={{ fontSize: "11px", textTransform: "uppercase", color: "var(--text-2)" }}>Currency Account</label>
        <div style={{ display: "flex", gap: "4px" }}>
          <button
            type="button"
            onClick={() => {
              setCurrency("KES");
              setError("");
            }}
            className={`filter-chip ${currency === "KES" ? "active" : ""}`}
            style={{ flex: 1, height: "32px", fontSize: "11px", borderRadius: "var(--radius-xl)", border: "1px solid var(--border)" }}
          >
            KES Account
          </button>
          <button
            type="button"
            onClick={() => {
              setCurrency("USD");
              setError("");
            }}
            className={`filter-chip ${currency === "USD" ? "active" : ""}`}
            style={{ flex: 1, height: "32px", fontSize: "11px", borderRadius: "var(--radius-xl)", border: "1px solid var(--border)" }}
          >
            USD Account
          </button>
        </div>
      </div>

      {/* Action switcher */}
      <div className="input-field-group">
        <label className="input-label" style={{ fontSize: "11px", textTransform: "uppercase", color: "var(--text-2)" }}>Transaction Type</label>
        <div style={{ display: "flex", gap: "4px" }}>
          <button
            type="button"
            onClick={() => {
              setActionType("deposit");
              setError("");
            }}
            className={`filter-chip ${actionType === "deposit" ? "active" : ""}`}
            style={{ flex: 1, height: "32px", fontSize: "11px", borderRadius: "var(--radius-xl)", border: "1px solid var(--border)" }}
          >
            Deposit
          </button>
          <button
            type="button"
            onClick={() => {
              setActionType("withdraw");
              setError("");
            }}
            className={`filter-chip ${actionType === "withdraw" ? "active" : ""}`}
            style={{ flex: 1, height: "32px", fontSize: "11px", borderRadius: "var(--radius-xl)", border: "1px solid var(--border)" }}
          >
            Withdraw
          </button>
        </div>
      </div>

      {/* Deposit/Withdraw Form */}
      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div className="input-field-group">
          <label className="input-label" style={{ fontSize: "11px", textTransform: "uppercase", color: "var(--text-2)" }}>Amount</label>
          <div style={{ position: "relative" }}>
            <input
              type="number"
              required
              step="0.01"
              className="text-input-box"
              placeholder="0.00"
              style={{ width: "100%", borderRadius: "var(--radius)" }}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
            <span style={{ position: "absolute", right: "12px", top: "12px", fontSize: "12px", fontFamily: "var(--font-mono)", color: "var(--text-2)" }}>
              {currency}
            </span>
          </div>
        </div>

        <button type="submit" className="sheet-btn primary" style={{ height: "40px", borderRadius: "var(--radius-xl)" }}>
          {actionType === "deposit" ? "Confirm Deposit" : "Confirm Withdrawal"}
        </button>
      </form>

      <div style={{ borderTop: "1px solid var(--border)", paddingTop: "14px", marginTop: "4px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "8px" }}>
          <span style={{ color: "var(--text-2)" }}>Vault Balance ({currency})</span>
          <strong style={{ color: "var(--accent-1)", fontFamily: "var(--font-mono)" }}>
            {currency === "USD" ? `$${savingsUSD.toFixed(2)}` : `${savingsKES.toFixed(2)} KES`}
          </strong>
        </div>

        <button
          type="button"
          disabled={!isYieldClaimable}
          onClick={handleClaimYield}
          className="sheet-btn secondary"
          style={{ width: "100%", height: "36px", fontSize: "12px", color: isYieldClaimable ? "var(--text-0)" : "var(--text-2)", opacity: isYieldClaimable ? 1 : 0.5, borderRadius: "var(--radius-xl)" }}
        >
          Distribute 5% Accrued Yield
        </button>
      </div>

    </div>
  );
}
