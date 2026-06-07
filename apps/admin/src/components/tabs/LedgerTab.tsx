"use client";

import React, { useState } from "react";
import { UserRecord } from "./UsersTab";
import { SuccessModal } from "../SuccessModal";
import { useRouter } from "next/navigation";

interface LedgerTabProps {
  selectedUser: UserRecord | null;
  userHistory: any[];
  onRefresh: () => void;
  onBackToUsers: () => void;
}

export function LedgerTab({
  selectedUser,
  userHistory,
  onRefresh,
  onBackToUsers,
}: LedgerTabProps) {
  const router = useRouter();
  const [loadingText, setLoadingText] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  
  // Success Modal State
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [successType, setSuccessType] = useState<"freeze" | "unfreeze" | "revert">("freeze");
  const [successData, setSuccessData] = useState<any>(null);

  if (!selectedUser) {
    return (
      <div className="p-8 text-center text-outline bg-surface-container-lowest border border-surface-container rounded-xl">
        <p className="mb-4">No user selected. Please select a user from the registry first.</p>
        <button onClick={onBackToUsers} className="px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-semibold hover:bg-primary-container">
          Go to Registry
        </button>
      </div>
    );
  }

  const checkIfFrozen = (tx: any) => {
    if (!tx.metadata) return false;
    try {
      const meta = typeof tx.metadata === "string" ? JSON.parse(tx.metadata) : tx.metadata;
      return meta.frozen === true;
    } catch (e) {
      return false;
    }
  };

  const checkIfReverted = (tx: any) => {
    if (!tx.metadata) return false;
    try {
      const meta = typeof tx.metadata === "string" ? JSON.parse(tx.metadata) : tx.metadata;
      return meta.reverted === true;
    } catch (e) {
      return false;
    }
  };

  const handleToggleFreeze = async (tx: any, isFrozen: boolean) => {
    setLoadingText(isFrozen ? "Freezing transaction funds..." : "Lifting security hold...");
    setErrorMessage(null);
    try {
      const res = await fetch("/api/freeze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ txid: tx.id, isFrozen }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Failed to update freeze status");
      } else {
        setSuccessType(isFrozen ? "freeze" : "unfreeze");
        setSuccessData({
          username: selectedUser.username,
          txid: tx.id,
          refNumber: tx.refNumber,
          amount: tx.amount,
          currency: tx.currency,
        });
        setIsSuccessOpen(true);
        onRefresh();
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Network error");
    } finally {
      setLoadingText(null);
    }
  };

  const handleRevert = async (tx: any) => {
    if (!confirm(`Are you sure you want to revert transaction ${tx.refNumber}? This will debit @${tx.receiverUsername} and credit @${tx.senderUsername}.`)) {
      return;
    }
    setLoadingText("Reverting ledger transaction...");
    setErrorMessage(null);
    try {
      const res = await fetch("/api/revert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ txid: tx.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Failed to revert transaction");
      } else {
        setSuccessType("revert");
        setSuccessData({
          txid: data.txid,
          refNumber: data.refNumber,
          originalTxId: tx.id,
          amount: tx.amount,
          currency: tx.currency,
          senderUsername: tx.receiverUsername, // debited from original receiver
          receiverUsername: tx.senderUsername, // credited back to original sender
        });
        setIsSuccessOpen(true);
        onRefresh();
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Network error");
    } finally {
      setLoadingText(null);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in relative">
      {/* Loading Overlay */}
      {loadingText && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-[9999] flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
            <span className="text-sm font-semibold text-primary">{loadingText}</span>
          </div>
        </div>
      )}

      {/* Success Receipt Modal */}
      <SuccessModal
        isOpen={isSuccessOpen}
        onClose={() => setIsSuccessOpen(false)}
        type={successType}
        data={successData}
      />

      <div className="flex justify-between items-center">
        <h3 className="text-title-md font-semibold text-primary">
          Transaction Lineage: @{selectedUser.username}
        </h3>
        <div className="flex gap-2">
          <button
            onClick={onBackToUsers}
            className="px-3 py-1.5 bg-surface-container border border-outline-variant rounded-lg text-xs font-semibold hover:bg-surface-container-highest transition-colors flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[14px]">arrow_back</span>
            <span>Registry</span>
          </button>
          <button
            onClick={onRefresh}
            className="px-3 py-1.5 bg-primary text-on-primary rounded-lg text-xs font-semibold hover:bg-primary-container transition-colors flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-[14px]">refresh</span>
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {errorMessage && (
        <div className="p-3 bg-emergency-red/10 border border-emergency-red/30 text-emergency-red text-xs rounded-xl flex items-center gap-2">
          <span className="material-symbols-outlined text-[16px]">error</span>
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="space-y-3">
        {userHistory.length > 0 ? (
          userHistory.map((tx: any) => {
            const isSender = tx.senderUsername === selectedUser.username;
            const isMint = tx.type === "MINT";
            const isCredit = tx.type === "CREDIT";
            const isDebit = tx.type === "DEBIT";
            const isRevert = tx.type === "REVERT";
            const txCurrency = tx.currency || "KES";

            let flowType: "sent" | "received" | "added" | "saved" = "sent";
            let amtPrefix = "-";
            let typeColor = "text-emergency-red";
            let typeBg = "bg-emergency-red/10";

            if (isMint || isCredit) {
              flowType = "received";
              amtPrefix = "+";
              typeColor = "text-tertiary-fixed-dim";
              typeBg = "bg-tertiary-fixed-dim/10";
            } else if (isDebit) {
              flowType = "sent";
              amtPrefix = "-";
              typeColor = "text-emergency-red";
              typeBg = "bg-emergency-red/10";
            } else if (tx.type.includes("SAVINGS")) {
              flowType = "saved";
              amtPrefix = tx.type === "SAVINGS_DEPOSIT" ? "-" : "+";
              typeColor = "text-secondary-container";
              typeBg = "bg-secondary-container/10";
            } else if (!isSender) {
              flowType = "received";
              amtPrefix = "+";
              typeColor = "text-tertiary-fixed-dim";
              typeBg = "bg-tertiary-fixed-dim/10";
            }

            const isFrozen = checkIfFrozen(tx);
            const isReverted = checkIfReverted(tx);

            const isIncoming = tx.receiverUsername === selectedUser.username;
            const canFreeze = isIncoming && !isMint && !isCredit && !isRevert && tx.status === "SUCCESS";
            const canRevert = tx.status === "SUCCESS" && !isReverted && !isRevert && !isMint;

            return (
              <div
                key={tx.id}
                className={`bg-surface-container-lowest border rounded-xl p-4 shadow-sm hover:shadow-md transition-all ${
                  isFrozen ? "border-emergency-red bg-emergency-red/[0.02]" : "border-surface-container"
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg ${typeBg} ${typeColor}`}>
                      {isFrozen ? "❄" : flowType === "sent" ? "↗" : flowType === "received" ? "↙" : "▼"}
                    </div>
                    <div>
                      <span className="font-semibold text-on-background flex items-center gap-1.5 flex-wrap">
                        {tx.type} &bull; {tx.senderUsername === selectedUser.username ? `@${tx.receiverUsername}` : `@${tx.senderUsername}`}
                        {isFrozen && (
                          <span className="text-[9px] bg-emergency-red text-white px-1.5 py-0.5 rounded font-bold uppercase">
                            Frozen
                          </span>
                        )}
                        {isReverted && (
                          <span className="text-[9px] bg-outline text-on-surface px-1.5 py-0.5 rounded font-bold uppercase">
                            Reverted
                          </span>
                        )}
                      </span>
                      <span className="text-xs text-outline font-mono block">
                        Ref: {tx.refNumber} &bull; ID: {tx.id.substring(0, 8)}...
                      </span>
                      {tx.note && (
                        <span className="block text-xs text-on-surface-variant italic mt-1">
                          "{tx.note}"
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right flex flex-col items-end shrink-0">
                    <span className={`font-mono font-bold ${typeColor}`}>
                      {amtPrefix}{Number(tx.amount).toFixed(2)} {txCurrency}
                    </span>
                    {tx.fee > 0 && (
                      <span className="text-[10px] text-outline">
                        (Fee: {Number(tx.fee).toFixed(2)} {txCurrency})
                      </span>
                    )}
                    <span className={`text-[10px] px-2 py-0.5 rounded font-semibold mt-1 ${
                      tx.status === "SUCCESS" ? "text-tertiary-fixed-dim bg-tertiary-fixed-dim/10" : "text-emergency-red bg-emergency-red/10"
                    }`}>
                      {tx.status}
                    </span>
                  </div>
                </div>

                {/* Audit Actions Bar */}
                <div className="mt-3 pt-3 border-t border-outline-variant/30 flex justify-between items-center gap-2">
                  <div className="flex gap-2">
                    {canFreeze && (
                      <button
                        onClick={() => handleToggleFreeze(tx, !isFrozen)}
                        className={`px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition flex items-center gap-1 ${
                          isFrozen
                            ? "bg-emergency-red text-white hover:bg-emergency-red/90"
                            : "bg-surface-container text-emergency-red border border-emergency-red/20 hover:bg-emergency-red/10"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[12px]">{isFrozen ? "ac_unit" : "lock"}</span>
                        <span>{isFrozen ? "Unfreeze Funds" : "Freeze Funds"}</span>
                      </button>
                    )}
                    {canRevert && (
                      <button
                        onClick={() => handleRevert(tx)}
                        className="px-3 py-1 bg-surface-container text-amber-600 border border-amber-500/20 hover:bg-amber-500/10 rounded-lg text-[10px] font-bold uppercase transition flex items-center gap-1"
                      >
                        <span className="material-symbols-outlined text-[12px]">undo</span>
                        <span>Revert Transaction</span>
                      </button>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      router.push(`/${selectedUser.username}/transaction/${tx.id}`);
                    }}
                    className="bg-surface-container text-primary border border-primary/20 hover:bg-primary/10 px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[12px]">account_tree</span>
                    <span>Trace Origin</span>
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-12 text-center text-outline bg-surface-container-lowest border border-surface-container rounded-xl">
            No transactions registered for @{selectedUser.username}
          </div>
        )}
      </div>
    </div>
  );
}
