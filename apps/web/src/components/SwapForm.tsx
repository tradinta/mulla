"use client";

import React, { useState } from "react";

interface SwapFormProps {
  balanceKES: number;
  balanceUSD: number;
  onSwapSuccess: () => void;
  setIsLoading: (loading: boolean) => void;
  setLoadingText: (text: string) => void;
  setSuccessData: (data: any) => void;
}

export function SwapForm({
  balanceKES,
  balanceUSD,
  onSwapSuccess,
  setIsLoading,
  setLoadingText,
  setSuccessData,
}: SwapFormProps) {
  const [amount, setAmount] = useState("");
  const [fromCurrency, setFromCurrency] = useState<"KES" | "USD">("KES");
  const [error, setError] = useState("");

  const toCurrency = fromCurrency === "KES" ? "USD" : "KES";
  const rate = fromCurrency === "USD" ? 130.0 : (1.0 / 130.0);
  const parsedAmt = parseFloat(amount) || 0;
  const estimatedPayout = parsedAmt * rate;

  const handleSwap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const amt = parseFloat(amount);
    if (isNaN(amt) || amt <= 0) {
      setError("Enter a valid amount");
      return;
    }

    if (fromCurrency === "KES" && balanceKES < amt) {
      setError("Insufficient KES balance");
      return;
    }
    if (fromCurrency === "USD" && balanceUSD < amt) {
      setError("Insufficient USD balance");
      return;
    }

    setIsLoading(true);
    setLoadingText("Exchanging...");

    try {
      const res = await fetch("/api/swap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromCurrency,
          toCurrency,
          amount: amt,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Exchange failed");
      } else {
        setSuccessData({
          title: "Exchange Successful",
          desc: `Swapped ${amt.toFixed(2)} ${fromCurrency} for ${estimatedPayout.toFixed(2)} ${toCurrency}`,
          amount: `${estimatedPayout.toFixed(2)} ${toCurrency}`,
          refId: data.refNumber || data.txid,
        });
        setAmount("");
        onSwapSuccess();
      }
    } catch (err: any) {
      setError(err.message || "Network error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSwap} className="link-card-form" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h4 className="form-title" style={{ margin: 0, textTransform: "uppercase", fontSize: "11px", letterSpacing: "1px", color: "var(--text-1)" }}>Currency Exchange</h4>
        <span style={{ fontSize: "10px", color: "var(--green)", fontWeight: 600 }}>1 USD = 130 KES</span>
      </div>

      {error && (
        <div style={{ color: "var(--red)", fontSize: "11px", padding: "6px 8px", background: "rgba(192, 57, 43, 0.08)", border: "1px solid rgba(192, 57, 43, 0.15)", borderRadius: "var(--radius-sm)" }}>
          {error}
        </div>
      )}

      {/* Direction selection */}
      <div className="input-field-group">
        <label className="input-label" style={{ fontSize: "11px", textTransform: "uppercase", color: "var(--text-2)" }}>Exchange Direction</label>
        <div style={{ display: "flex", gap: "4px" }}>
          <button
            type="button"
            onClick={() => {
              setFromCurrency("KES");
              setError("");
            }}
            className={`filter-chip ${fromCurrency === "KES" ? "active" : ""}`}
            style={{ flex: 1, height: "32px", fontSize: "11px", borderRadius: "var(--radius-xl)", border: "1px solid var(--border)" }}
          >
            KES to USD
          </button>
          <button
            type="button"
            onClick={() => {
              setFromCurrency("USD");
              setError("");
            }}
            className={`filter-chip ${fromCurrency === "USD" ? "active" : ""}`}
            style={{ flex: 1, height: "32px", fontSize: "11px", borderRadius: "var(--radius-xl)", border: "1px solid var(--border)" }}
          >
            USD to KES
          </button>
        </div>
      </div>

      <div className="input-field-group">
        <label className="input-label" style={{ fontSize: "11px", textTransform: "uppercase", color: "var(--text-2)" }}>Sell Amount</label>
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
            {fromCurrency}
          </span>
        </div>
      </div>

      <div style={{ padding: "12px", background: "var(--bg-1)", border: "1px solid var(--border)", borderRadius: "var(--radius)", display: "flex", flexDirection: "column", gap: "6px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
          <span style={{ color: "var(--text-2)" }}>Exchange Rate:</span>
          <strong style={{ color: "var(--text-0)" }}>1 {fromCurrency} = {rate.toFixed(4)} {toCurrency}</strong>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px" }}>
          <span style={{ color: "var(--text-2)" }}>Estimated Payout:</span>
          <strong style={{ color: "var(--accent-1)", fontFamily: "var(--font-mono)" }}>
            {estimatedPayout.toFixed(2)} {toCurrency}
          </strong>
        </div>
      </div>

      <button type="submit" className="sheet-btn primary" style={{ height: "40px", borderRadius: "var(--radius-xl)" }}>
        Confirm Exchange
      </button>
    </form>
  );
}
