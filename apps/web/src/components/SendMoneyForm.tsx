"use client";

import React, { useState } from "react";

interface SendMoneyFormProps {
  balanceKES: number;
  balanceUSD: number;
  dailyLimit: number;
  amountSpentToday: number;
  onTransferSuccess: () => void;
  setIsLoading: (loading: boolean) => void;
  setLoadingText: (text: string) => void;
  setSuccessData: (data: any) => void;
}

export function SendMoneyForm({
  balanceKES,
  balanceUSD,
  dailyLimit,
  amountSpentToday,
  onTransferSuccess,
  setIsLoading,
  setLoadingText,
  setSuccessData,
}: SendMoneyFormProps) {
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<"KES" | "USD">("KES");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [confirmStep, setConfirmStep] = useState(false);

  const parsedAmt = parseFloat(amount) || 0;
  
  // Calculate dynamic fees
  const fee = parsedAmt * 0.01;
  const minFee = currency === "USD" ? 0.01 : 0.10;
  const maxFee = currency === "USD" ? 10.00 : 10.00;
  const calculatedFee = parsedAmt > 0 ? Math.min(Math.max(fee, minFee), maxFee) : 0;
  const totalDeduction = parsedAmt + calculatedFee;

  const handleValidation = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (parsedAmt <= 0) {
      setError("Amount must be greater than zero");
      return;
    }

    if (!recipient.trim()) {
      setError("Recipient handle is required");
      return;
    }

    const available = currency === "USD" ? balanceUSD : balanceKES;
    if (available < totalDeduction) {
      setError(`Insufficient funds. Need ${totalDeduction.toFixed(2)} ${currency} but have ${available.toFixed(2)}.`);
      return;
    }

    if (currency === "KES" && amountSpentToday + parsedAmt > dailyLimit) {
      setError(`Daily limit exceeded. Remaining limit is ${(dailyLimit - amountSpentToday).toFixed(2)} KES.`);
      return;
    }

    setConfirmStep(true);
  };

  const handleSend = async () => {
    setIsLoading(true);
    setLoadingText("Sending...");
    setError("");
    try {
      const res = await fetch("/api/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          receiverUsername: recipient.replace("@", "").trim(),
          amount: parsedAmt,
          note,
          currency,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Transfer failed");
        setConfirmStep(false);
      } else {
        setSuccessData({
          title: "Transfer Complete",
          desc: `Transferred funds to @${recipient.replace("@", "").trim()}`,
          amount: `${parsedAmt.toFixed(2)} ${currency}`,
          recipient: `@${recipient.replace("@", "").trim()}`,
          refId: data.refNumber || data.txid,
        });

        // Reset
        setRecipient("");
        setAmount("");
        setNote("");
        setConfirmStep(false);
        onTransferSuccess();
      }
    } catch (err: any) {
      setError(err.message || "Network error");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="link-card-form" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      <h4 className="form-title" style={{ margin: 0, textTransform: "uppercase", fontSize: "11px", letterSpacing: "1px", color: "var(--text-1)" }}>Send Funds</h4>

      {error && (
        <div style={{ color: "var(--red)", fontSize: "11px", padding: "6px 8px", background: "rgba(192, 57, 43, 0.08)", border: "1px solid rgba(192, 57, 43, 0.15)", borderRadius: "var(--radius-sm)" }}>
          {error}
        </div>
      )}

      {!confirmStep ? (
        <form onSubmit={handleValidation} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {/* Currency selection */}
          <div className="input-field-group">
            <label className="input-label" style={{ fontSize: "11px", textTransform: "uppercase", color: "var(--text-2)" }}>Currency</label>
            <div style={{ display: "flex", gap: "4px" }}>
              <button
                type="button"
                onClick={() => setCurrency("KES")}
                className={`filter-chip ${currency === "KES" ? "active" : ""}`}
                style={{ flex: 1, height: "32px", fontSize: "11px", borderRadius: "var(--radius-xl)", border: "1px solid var(--border)" }}
              >
                KES
              </button>
              <button
                type="button"
                onClick={() => setCurrency("USD")}
                className={`filter-chip ${currency === "USD" ? "active" : ""}`}
                style={{ flex: 1, height: "32px", fontSize: "11px", borderRadius: "var(--radius-xl)", border: "1px solid var(--border)" }}
              >
                USD
              </button>
            </div>
          </div>

          <div className="input-field-group">
            <label className="input-label" style={{ fontSize: "11px", textTransform: "uppercase", color: "var(--text-2)" }}>Recipient Handle</label>
            <input
              type="text"
              required
              className="text-input-box"
              placeholder="e.g. john"
              style={{ borderRadius: "var(--radius)" }}
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
            />
          </div>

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

          <div className="input-field-group">
            <label className="input-label" style={{ fontSize: "11px", textTransform: "uppercase", color: "var(--text-2)" }}>Memo</label>
            <input
              type="text"
              className="text-input-box"
              placeholder="Description"
              style={{ borderRadius: "var(--radius)" }}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <button type="submit" className="sheet-btn primary" style={{ height: "40px", borderRadius: "var(--radius-xl)", marginTop: "4px" }}>
            Continue
          </button>
        </form>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ padding: "14px", background: "var(--bg-1)", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}>
            <div style={{ fontSize: "10px", color: "var(--text-2)", textTransform: "uppercase", fontWeight: "700" }}>Lineage Check</div>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                <span>To handle:</span>
                <strong style={{ color: "var(--accent-1)" }}>@{recipient}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                <span>Principal Value:</span>
                <strong style={{ fontFamily: "var(--font-mono)", color: "var(--text-0)" }}>{parsedAmt.toFixed(2)} {currency}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                <span>Network Fee (1%):</span>
                <strong style={{ fontFamily: "var(--font-mono)", color: "var(--text-1)" }}>{calculatedFee.toFixed(2)} {currency}</strong>
              </div>
              <div style={{ borderTop: "1px solid var(--border)", marginTop: "4px", paddingTop: "8px", display: "flex", justifyContent: "space-between", fontSize: "14px" }}>
                <span>Total Deduction:</span>
                <strong style={{ fontFamily: "var(--font-mono)", color: "var(--accent-2)" }}>{totalDeduction.toFixed(2)} {currency}</strong>
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "6px" }}>
            <button
              onClick={() => setConfirmStep(false)}
              className="sheet-btn secondary"
              style={{ flex: 1, height: "40px", borderRadius: "var(--radius-xl)" }}
            >
              Back
            </button>
            <button
              onClick={handleSend}
              className="sheet-btn primary"
              style={{ flex: 1, height: "40px", borderRadius: "var(--radius-xl)" }}
            >
              Send Funds
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
