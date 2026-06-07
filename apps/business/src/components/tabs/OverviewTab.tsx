import React from "react";

interface MerchantTransaction {
  id: string;
  customerEmail: string;
  amount: number;
  fee: number;
  currency: string;
  date: string;
  status: "succeeded" | "failed" | "pending";
  type: string;
  refNumber: string | null;
}

interface OverviewTabProps {
  transactions: MerchantTransaction[];
  balanceKES: number;
  balanceUSD: number;
  tillNumber?: string;
}

export function OverviewTab({ transactions, balanceKES, balanceUSD, tillNumber }: OverviewTabProps) {
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-container-margin">
        <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container">
          <p className="text-label-caps text-outline uppercase tracking-wider text-[11px] font-semibold">USD Balance</p>
          <p className="text-price-display text-primary mt-2">
            ${balanceUSD.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <div className="mt-4 flex items-center text-outline text-xs">
            <span className="material-symbols-outlined text-[16px] mr-1">wallet</span>
            <span>Mulla USD Wallet</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container">
          <p className="text-label-caps text-outline uppercase tracking-wider text-[11px] font-semibold">KES Balance</p>
          <p className="text-price-display text-primary mt-2">
            KES {balanceKES.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <div className="mt-4 flex items-center text-outline text-xs">
            <span className="material-symbols-outlined text-[16px] mr-1">account_balance</span>
            <span>Mulla KES Wallet</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container">
          <p className="text-label-caps text-outline uppercase tracking-wider text-[11px] font-semibold">Total Payments</p>
          <p className="text-price-display text-primary mt-2">{transactions.length}</p>
          <div className="mt-4 flex items-center text-outline text-xs">
            <span className="material-symbols-outlined text-[16px] mr-1">history</span>
            <span>Ledger records loaded</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest rounded-xl p-card-padding shadow-[0_4px_20px_-4px_rgba(49,103,97,0.04)] border border-surface-container">
          <p className="text-label-caps text-outline uppercase tracking-wider text-[11px] font-semibold">Business Till Number</p>
          <p className="text-price-display text-primary mt-2 tracking-widest text-[24px] font-mono">
            {tillNumber || "Generating..."}
          </p>
          <div className="mt-4 flex items-center text-outline text-xs">
            <span className="material-symbols-outlined text-[16px] mr-1">pin</span>
            <span>8-digit Mulla Till</span>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div>
        <h2 className="text-title-md font-semibold text-primary mb-4">Merchant Transactions</h2>
        <div className="bg-surface-container-lowest border border-surface-container rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-outline-variant text-outline font-semibold">
                  <th className="p-4">Reference No.</th>
                  <th className="p-4">Customer / Partner</th>
                  <th className="p-4">Type</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-outline text-xs">
                      No payments processed yet. Launch a test payment using the Sandbox tab!
                    </td>
                  </tr>
                ) : (
                  transactions.map((t) => (
                    <tr key={t.id} className="border-b border-outline-variant/30 hover:bg-surface-container-low/30 transition-colors">
                      <td className="p-4 font-mono text-xs text-on-background">
                        {t.refNumber || t.id.substring(0, 13)}
                      </td>
                      <td className="p-4 text-on-surface-variant font-medium">{t.customerEmail}</td>
                      <td className="p-4 text-outline font-semibold text-xs uppercase">{t.type}</td>
                      <td className="p-4 font-mono font-bold text-primary">
                        {t.currency} {t.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="p-4 text-outline text-xs">{new Date(t.date).toLocaleString()}</td>
                      <td className="p-4">
                        <span
                          className={`text-[10px] px-2.5 py-0.5 rounded font-semibold uppercase ${
                            t.status === "succeeded"
                              ? "bg-tertiary-fixed-dim/10 text-tertiary-fixed-dim"
                              : "bg-emergency-red/10 text-emergency-red"
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
