"use client";

import React from "react";

interface SuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "freeze" | "unfreeze" | "revert";
  data: {
    txid?: string;
    refNumber?: string;
    amount?: number | string;
    currency?: string;
    username?: string;
    originalTxId?: string;
    originalRef?: string;
    senderUsername?: string;
    receiverUsername?: string;
    message?: string;
    timestamp?: string;
  } | null;
}

export function SuccessModal({ isOpen, onClose, type, data }: SuccessModalProps) {
  if (!isOpen || !data) return null;

  return (
    <div className="fixed inset-0 bg-on-background/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6 shadow-2xl animate-scale-in relative overflow-hidden">
        {/* Decorative Success Glow */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-tertiary-fixed-dim/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-primary/10 rounded-full blur-3xl pointer-events-none"></div>

        {/* Success Icon Header */}
        <div className="flex flex-col items-center text-center mt-2 mb-6">
          <div className="w-16 h-16 rounded-full bg-tertiary-fixed-dim/10 border-2 border-tertiary-fixed-dim flex items-center justify-center text-tertiary-fixed-dim mb-4 shadow-inner">
            <span className="material-symbols-outlined text-[36px] animate-pulse">
              {type === "revert" ? "history" : type === "freeze" ? "lock" : "lock_open"}
            </span>
          </div>
          <h3 className="text-headline-md font-bold text-primary tracking-tight">
            {type === "revert" && "Transaction Reverted"}
            {type === "freeze" && "Funds Frozen"}
            {type === "unfreeze" && "Funds Unfrozen"}
          </h3>
          <p className="text-body-sm text-outline mt-1 font-medium">
            Sovereign Ledger Operation Completed Successfully
          </p>
        </div>

        {/* Detailed Receipt/Audit Info */}
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-xl p-4 space-y-3 font-sans text-sm">
          {type === "revert" && (
            <>
              <div className="flex justify-between items-center py-1.5 border-b border-outline-variant/20">
                <span className="text-outline font-semibold">Revert TXID</span>
                <span className="font-mono text-xs font-bold text-on-surface select-all">{data.txid}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-outline-variant/20">
                <span className="text-outline font-semibold">Revert Ref</span>
                <span className="font-mono text-xs font-bold text-primary select-all">{data.refNumber}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-outline-variant/20">
                <span className="text-outline font-semibold">Original TXID</span>
                <span className="font-mono text-xs text-outline select-all">{data.originalTxId}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-outline-variant/20">
                <span className="text-outline font-semibold">Reverted Amount</span>
                <span className="font-mono text-sm font-bold text-emergency-red">
                  -{Number(data.amount).toFixed(2)} {data.currency}
                </span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-outline-variant/20">
                <span className="text-outline font-semibold">Debited Account</span>
                <span className="font-semibold text-on-surface">@{data.senderUsername}</span>
              </div>
              <div className="flex justify-between items-center py-1.5">
                <span className="text-outline font-semibold">Credited Account</span>
                <span className="font-semibold text-tertiary-fixed-dim">@{data.receiverUsername}</span>
              </div>
            </>
          )}

          {(type === "freeze" || type === "unfreeze") && (
            <>
              <div className="flex justify-between items-center py-1.5 border-b border-outline-variant/20">
                <span className="text-outline font-semibold">Target User</span>
                <span className="font-semibold text-primary">@{data.username}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-outline-variant/20">
                <span className="text-outline font-semibold">Transaction ID</span>
                <span className="font-mono text-xs font-bold text-on-surface select-all">{data.txid}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-outline-variant/20">
                <span className="text-outline font-semibold">Transaction Ref</span>
                <span className="font-mono text-xs font-bold text-on-surface select-all">{data.refNumber}</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-outline-variant/20">
                <span className="text-outline font-semibold">Amount Impacted</span>
                <span className="font-mono text-sm font-bold text-primary">
                  {Number(data.amount).toFixed(2)} {data.currency}
                </span>
              </div>
              <div className="flex justify-between items-start py-1.5">
                <span className="text-outline font-semibold shrink-0">Status Details</span>
                <span className="text-xs text-on-surface-variant text-right leading-normal max-w-[240px]">
                  {type === "freeze" 
                    ? "Funds are now locked under an active security hold. This balance is excluded from the user's spendable balance."
                    : "Security hold lifted. These funds have been released and returned to the user's spendable balance."
                  }
                </span>
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="mt-6 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="w-full py-3 bg-primary hover:bg-primary-container text-on-primary font-bold rounded-xl text-sm transition-all shadow-md flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-[18px]">check</span>
            <span>Acknowledge Receipt</span>
          </button>
        </div>
      </div>
    </div>
  );
}
