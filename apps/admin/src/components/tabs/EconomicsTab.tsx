import React, { useState } from "react";

interface AdminStats {
  totalCirculatingKES: number;
  centralReserveBalanceKES: number;
  totalMintedKES: number;
  totalFeesKES: number;
  totalCirculatingUSD: number;
  centralReserveBalanceUSD: number;
  totalMintedUSD: number;
  totalFeesUSD: number;
  totalUsers: number;
  totalTransactions: number;
}

interface EconomicsTabProps {
  stats: AdminStats | null;
}

export function EconomicsTab({ stats }: EconomicsTabProps) {
  const [reconciling, setReconciling] = useState(false);
  const [reconcileResult, setReconcileResult] = useState<{
    success: boolean;
    message: string;
    report: any[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fee configuration states
  const [feeInput, setFeeInput] = useState("1.5");
  const [savingFee, setSavingFee] = useState(false);
  const [feeMessage, setFeeMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  React.useEffect(() => {
    fetchFeeSetting();
  }, []);

  const fetchFeeSetting = async () => {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) {
        const data = await res.json();
        setFeeInput(data.businessFeePercentage.toString());
      }
    } catch (e) {
      console.error("Failed to fetch settings", e);
    }
  };

  const handleSaveFee = async () => {
    setSavingFee(true);
    setFeeMessage(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ businessFeePercentage: parseFloat(feeInput) })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setFeeMessage({ text: "Fee setting saved successfully!", type: "success" });
        setTimeout(() => setFeeMessage(null), 3000);
      } else {
        setFeeMessage({ text: data.error || "Failed to save settings", type: "error" });
      }
    } catch (err: any) {
      setFeeMessage({ text: err.message || "An unexpected error occurred", type: "error" });
    } finally {
      setSavingFee(false);
    }
  };

  const handleReconcile = async () => {
    setReconciling(true);
    setReconcileResult(null);
    setError(null);

    try {
      const res = await fetch("/api/reconcile", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.success) {
        setReconcileResult(data);
      } else {
        setError(data.error || "Failed to reconcile network balances");
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred");
    } finally {
      setReconciling(false);
    }
  };

  if (!stats) return <div className="p-8 text-center text-text-secondary">Loading reserve metrics...</div>;

  return (
    <div className="space-y-section-gap animate-fade-in">
      {/* KES SECTION */}
      <div>
        <h3 className="text-label-caps text-outline border-b border-outline-variant pb-2 mb-4 uppercase tracking-wider font-semibold">
          Kenyan Shilling (KES) Reserve Ledger
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-container-margin">
          <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container">
            <p className="text-label-caps text-outline">Circulating KES</p>
            <p className="text-price-display text-primary mt-2">
              KES {stats.totalCirculatingKES.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container">
            <p className="text-label-caps text-outline">Reserve KES Balance</p>
            <p className="text-price-display text-secondary-container mt-2">
              KES {stats.centralReserveBalanceKES.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container">
            <p className="text-label-caps text-outline">Total KES Minted</p>
            <p className="text-price-display text-primary mt-2">
              KES {stats.totalMintedKES.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container">
            <p className="text-label-caps text-outline">KES Fees Collected</p>
            <p className="text-price-display text-tertiary-fixed-dim mt-2">
              KES {stats.totalFeesKES.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>

      {/* USD SECTION */}
      <div>
        <h3 className="text-label-caps text-outline border-b border-outline-variant pb-2 mb-4 uppercase tracking-wider font-semibold">
          United States Dollar (USD) Reserve Ledger
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-container-margin">
          <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container">
            <p className="text-label-caps text-outline">Circulating USD</p>
            <p className="text-price-display text-primary mt-2">
              $ {stats.totalCirculatingUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container">
            <p className="text-label-caps text-outline">Reserve USD Balance</p>
            <p className="text-price-display text-secondary-container mt-2">
              $ {stats.centralReserveBalanceUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container">
            <p className="text-label-caps text-outline">Total USD Minted</p>
            <p className="text-price-display text-primary mt-2">
              $ {stats.totalMintedUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
          <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container">
            <p className="text-label-caps text-outline">USD Fees Collected</p>
            <p className="text-price-display text-tertiary-fixed-dim mt-2">
              $ {stats.totalFeesUSD.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>

      {/* SYSTEM STATS & INTEGRITY CONTROL */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-container-margin">
        {/* TELEMETRY */}
        <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container flex flex-col justify-between">
          <div>
            <p className="text-label-caps text-outline font-semibold mb-3">Audit Telemetry</p>
            <div className="flex gap-12 mt-4">
              <div>
                <span className="text-xs text-text-secondary block">Registered Users</span>
                <strong className="text-xl text-on-background">{stats.totalUsers}</strong>
              </div>
              <div>
                <span className="text-xs text-text-secondary block">Ledger Operations</span>
                <strong className="text-xl text-on-background">{stats.totalTransactions} TXs</strong>
              </div>
            </div>
          </div>
          <div className="text-xs text-text-secondary mt-6 border-t border-outline-variant pt-3">
            Ledger status: <span className="text-success font-semibold">Healthy</span>. Coins are traced back to their respective mint roots.
          </div>
        </div>

        {/* INTEGRITY CONTROL */}
        <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container">
          <p className="text-label-caps text-outline font-semibold mb-3">Network Integrity & Self-Healing</p>
          <p className="text-xs text-text-secondary mb-4 leading-relaxed">
            Scan the entire network to detect and eliminate any manually modified database balances ("illegal coins") or restore any unauthorized balance reductions. 
            Forces the database ledger fields to strictly match the verified transaction lineage history.
          </p>

          <button
            onClick={handleReconcile}
            disabled={reconciling}
            className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
              reconciling
                ? "bg-surface-container text-text-secondary cursor-not-allowed"
                : "bg-error text-on-error hover:bg-error/90 active:scale-95 shadow-[0_4px_12px_rgba(186,26,26,0.2)]"
            }`}
          >
            {reconciling ? (
              <>
                <svg className="animate-spin h-4 w-4 text-text-secondary" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Scanning and Healing Network Balances...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-sm">security</span>
                Reconcile & Heal Balances
              </>
            )}
          </button>

          {error && (
            <div className="mt-4 p-3 bg-error-container/30 border border-error/20 rounded-lg text-error text-xs">
              {error}
            </div>
          )}

          {reconcileResult && (
            <div className="mt-4 p-3 bg-success-container/10 border border-success/20 rounded-lg text-xs animate-fade-in">
              <p className="text-success font-semibold mb-2">{reconcileResult.message}</p>
              {reconcileResult.report.length > 0 ? (
                <div className="max-h-40 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                  {reconcileResult.report.map((item, idx) => (
                    <div key={idx} className="bg-surface-container/30 p-2 rounded border border-outline-variant/30">
                      <span className="font-semibold text-primary">@{item.username}</span>:
                      <div className="grid grid-cols-2 gap-1 mt-1 text-[11px] text-text-secondary">
                        {Math.abs(item.kes.diff) > 0 && (
                          <div>KES: {item.kes.diff > 0 ? "Restored" : "Removed"} {Math.abs(item.kes.diff).toFixed(2)}</div>
                        )}
                        {Math.abs(item.savingsKES.diff) > 0 && (
                          <div>Savings KES: {item.savingsKES.diff > 0 ? "Restored" : "Removed"} {Math.abs(item.savingsKES.diff).toFixed(2)}</div>
                        )}
                        {Math.abs(item.usd.diff) > 0 && (
                          <div>USD: {item.usd.diff > 0 ? "Restored" : "Removed"} {Math.abs(item.usd.diff).toFixed(2)}</div>
                        )}
                        {Math.abs(item.savingsUSD.diff) > 0 && (
                          <div>Savings USD: {item.savingsUSD.diff > 0 ? "Restored" : "Removed"} {Math.abs(item.savingsUSD.diff).toFixed(2)}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-text-secondary text-[11px]">All user balances match their verified transaction lineage history perfectly. No issues found.</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* SYSTEM CONFIGURATION */}
      <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container">
        <h4 className="text-label-caps text-outline font-semibold mb-3">System Settings & Fees</h4>
        <p className="text-xs text-text-secondary mb-4 leading-relaxed">
          Configure global transaction parameters. Personal transfers are always free. Business payments and payouts are charged the percentage rate set below.
        </p>
        
        <div className="flex flex-col sm:flex-row sm:items-end gap-4 max-w-md">
          <div className="flex-1">
            <label className="text-[11px] text-outline uppercase block font-semibold mb-1">Business Transaction Fee (%)</label>
            <div className="relative">
              <input
                type="number"
                step="0.1"
                min="0"
                value={feeInput}
                onChange={(e) => setFeeInput(e.target.value)}
                className="w-full bg-surface-container border border-outline-variant/60 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-primary font-mono"
              />
              <span className="absolute right-3 top-2.5 text-text-secondary text-sm">%</span>
            </div>
          </div>
          <button
            onClick={handleSaveFee}
            disabled={savingFee}
            className={`py-2 px-6 rounded-lg text-sm font-semibold transition-all shrink-0 ${
              savingFee
                ? "bg-surface-container text-text-secondary cursor-not-allowed"
                : "bg-primary text-on-primary hover:bg-primary/90 active:scale-95 shadow-[0_4px_12px_rgba(var(--primary-rgb),0.2)]"
            }`}
          >
            {savingFee ? "Saving..." : "Save Settings"}
          </button>
        </div>
        
        {feeMessage && (
          <p className={`text-xs mt-2 font-medium ${feeMessage.type === "success" ? "text-success" : "text-error"}`}>
            {feeMessage.text}
          </p>
        )}
      </div>
    </div>
  );
}
