"use client";

import React, { useState, useEffect, use } from "react";
import { AdminShell } from "@/components/AdminShell";
import { SuccessModal } from "@/components/SuccessModal";
import { useRouter } from "next/navigation";

interface TransactionPageProps {
  params: Promise<{ username: string; transactionID: string }>;
}

export default function TransactionDetailPage({ params }: TransactionPageProps) {
  const router = useRouter();
  const { username, transactionID } = use(params);

  const [loading, setLoading] = useState(true);
  const [loadingText, setLoadingText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [txDetails, setTxDetails] = useState<any | null>(null);
  const [userRecord, setUserRecord] = useState<any | null>(null);

  // Success Modal State
  const [isSuccessOpen, setIsSuccessOpen] = useState(false);
  const [successType, setSuccessType] = useState<"freeze" | "unfreeze" | "revert">("freeze");
  const [successData, setSuccessData] = useState<any>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch user record for sidebar
      const usersRes = await fetch("/api/users");
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        const matched = usersData.users.find(
          (u: any) => u.username.toLowerCase() === username.toLowerCase()
        );
        if (matched) {
          setUserRecord(matched);
        }
      }

      // 2. Fetch lineage tree
      const res = await fetch(`/api/lineage?txid=${transactionID}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load transaction details");
      } else {
        setTxDetails(data.tree);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to fetch transaction details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [transactionID]);

  const checkIfFrozen = (tx: any) => {
    if (!tx || !tx.metadata) return false;
    try {
      const meta = typeof tx.metadata === "string" ? JSON.parse(tx.metadata) : tx.metadata;
      return meta.frozen === true;
    } catch (e) {
      return false;
    }
  };

  const checkIfReverted = (tx: any) => {
    if (!tx || !tx.metadata) return false;
    try {
      const meta = typeof tx.metadata === "string" ? JSON.parse(tx.metadata) : tx.metadata;
      return meta.reverted === true;
    } catch (e) {
      return false;
    }
  };

  const handleToggleFreeze = async (isFrozen: boolean) => {
    if (!txDetails) return;
    setLoadingText(isFrozen ? "Freezing transaction funds..." : "Lifting security hold...");
    try {
      const res = await fetch("/api/freeze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ txid: txDetails.id, isFrozen }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to update freeze status");
      } else {
        setSuccessType(isFrozen ? "freeze" : "unfreeze");
        setSuccessData({
          username,
          txid: txDetails.id,
          refNumber: txDetails.refNumber,
          amount: txDetails.amount,
          currency: txDetails.currency,
        });
        setIsSuccessOpen(true);
        loadData();
      }
    } catch (err: any) {
      alert(err.message || "Network error");
    } finally {
      setLoadingText(null);
    }
  };

  const handleRevert = async () => {
    if (!txDetails) return;
    if (!confirm(`Are you sure you want to revert transaction ${txDetails.refNumber}? This will debit @${txDetails.receiverUsername} and credit @${txDetails.senderUsername}.`)) {
      return;
    }
    setLoadingText("Reverting ledger transaction...");
    try {
      const res = await fetch("/api/revert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ txid: txDetails.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Failed to revert transaction");
      } else {
        setSuccessType("revert");
        setSuccessData({
          txid: data.txid,
          refNumber: data.refNumber,
          originalTxId: txDetails.id,
          amount: txDetails.amount,
          currency: txDetails.currency,
          senderUsername: txDetails.receiverUsername,
          receiverUsername: txDetails.senderUsername,
        });
        setIsSuccessOpen(true);
        loadData();
      }
    } catch (err: any) {
      alert(err.message || "Network error");
    } finally {
      setLoadingText(null);
    }
  };

  const renderLineageNode = (node: any, depth = 0) => {
    if (!node) return null;
    return (
      <div key={node.id} className="pl-6 border-l-2 border-primary/20 my-4 relative">
        {/* Connector indicator */}
        <div className="absolute left-[-5px] top-[14px] w-2.5 h-2.5 rounded-full bg-primary shadow-sm border border-background" />
        
        <div className="bg-surface-container-low border border-outline-variant/30 rounded-xl p-4 space-y-2 hover:border-primary/45 transition-colors shadow-sm">
          <div className="flex justify-between items-center flex-wrap gap-2">
            <span className="text-xs font-bold text-primary tracking-wider uppercase bg-primary/10 px-2 py-0.5 rounded">
              {node.type}
            </span>
            <span className="font-mono font-bold text-on-surface text-base">
              {Number(node.amount).toFixed(2)} {node.currency}
            </span>
          </div>

          <div className="text-xs text-on-surface-variant flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold hover:underline cursor-pointer" onClick={() => router.push(`/${node.senderUsername}/audit`)}>
              @{node.senderUsername}
            </span>
            <span className="text-outline">&rarr;</span>
            <span className="font-semibold hover:underline cursor-pointer" onClick={() => router.push(`/${node.receiverUsername}/audit`)}>
              @{node.receiverUsername}
            </span>
          </div>

          <div className="flex justify-between items-center gap-4 text-[10px] text-outline pt-1 border-t border-outline-variant/20">
            <span>Ref: {node.refNumber || node.id.substring(0, 8)}</span>
            <span>{new Date(node.createdAt).toLocaleString()}</span>
          </div>

          {node.type === "MINT" && (
            <div className="pt-1">
              <span className="inline-block text-[9px] bg-tertiary-fixed-dim/20 text-tertiary px-1.5 py-0.5 rounded font-bold uppercase">
                Sovereign Mint
              </span>
            </div>
          )}
        </div>

        {node.parents && node.parents.length > 0 && (
          <div className="mt-3 space-y-3">
            {node.parents.map((parent: any) => renderLineageNode(parent, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  const isFrozen = checkIfFrozen(txDetails);
  const isReverted = checkIfReverted(txDetails);
  
  // Controls
  const isIncoming = txDetails && txDetails.receiverUsername === username;
  const canFreeze = txDetails && isIncoming && txDetails.type !== "MINT" && txDetails.type !== "CREDIT" && txDetails.type !== "REVERT" && txDetails.status === "SUCCESS";
  const canRevert = txDetails && txDetails.status === "SUCCESS" && !isReverted && txDetails.type !== "REVERT" && txDetails.type !== "MINT";

  return (
    <AdminShell
      activeTab="ledger"
      title="Provenance Explorer"
      selectedUser={userRecord}
      onRefresh={loadData}
      loading={loading || loadingText !== null}
    >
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

      <div className="flex items-center gap-2 justify-between">
        <button
          onClick={() => router.push(`/${username}/audit`)}
          className="px-4 py-2 bg-surface-container border border-outline-variant rounded-lg text-xs font-semibold hover:bg-surface-container-highest transition-colors flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[16px]">arrow_back</span>
          <span>Back to Audit Log</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-emergency-red/10 border border-emergency-red/30 text-emergency-red text-sm rounded-xl animate-fade-in flex items-center gap-2">
          <span className="material-symbols-outlined">error</span>
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && txDetails && (
        <div className="space-y-6">
          {/* Card detailing current transaction */}
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex justify-between items-start flex-wrap gap-4 pb-4 border-b border-outline-variant/20">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-headline-md font-bold text-primary tracking-tight">
                    {txDetails.type}
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                    txDetails.status === "SUCCESS" ? "text-tertiary-fixed-dim bg-tertiary-fixed-dim/10" : "text-emergency-red bg-emergency-red/10"
                  }`}>
                    {txDetails.status}
                  </span>
                  {isFrozen && (
                    <span className="text-[10px] bg-emergency-red text-white px-2 py-0.5 rounded font-bold uppercase">
                      Frozen
                    </span>
                  )}
                  {isReverted && (
                    <span className="text-[10px] bg-outline text-on-surface px-2 py-0.5 rounded font-bold uppercase">
                      Reverted
                    </span>
                  )}
                </div>
                <p className="text-xs text-outline font-mono mt-1 select-all">
                  Ref: {txDetails.refNumber} &bull; TXID: {txDetails.id}
                </p>
              </div>

              <div className="text-right">
                <span className="text-headline-md font-bold font-mono text-primary">
                  {Number(txDetails.amount).toFixed(2)} {txDetails.currency}
                </span>
                {txDetails.fee > 0 && (
                  <p className="text-xs text-outline font-mono">
                    Fee: {Number(txDetails.fee).toFixed(2)} {txDetails.currency}
                  </p>
                )}
              </div>
            </div>

            {/* Grid details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm pt-2">
              <div className="space-y-2">
                <div>
                  <span className="text-outline text-xs block font-semibold uppercase">Sender Account</span>
                  <span className="font-semibold text-on-surface hover:underline cursor-pointer" onClick={() => router.push(`/${txDetails.senderUsername}/audit`)}>
                    @{txDetails.senderUsername}
                  </span>
                </div>
                <div>
                  <span className="text-outline text-xs block font-semibold uppercase">Receiver Account</span>
                  <span className="font-semibold text-on-surface hover:underline cursor-pointer" onClick={() => router.push(`/${txDetails.receiverUsername}/audit`)}>
                    @{txDetails.receiverUsername}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div>
                  <span className="text-outline text-xs block font-semibold uppercase">Date & Time</span>
                  <span className="font-semibold text-on-surface">
                    {new Date(txDetails.createdAt).toLocaleString()}
                  </span>
                </div>
                {txDetails.note && (
                  <div>
                    <span className="text-outline text-xs block font-semibold uppercase">Memo</span>
                    <span className="italic text-on-surface-variant">"{txDetails.note}"</span>
                  </div>
                )}
              </div>
            </div>

            {/* Transaction Controls */}
            {(canFreeze || canRevert) && (
              <div className="pt-4 border-t border-outline-variant/20 flex gap-2">
                {canFreeze && (
                  <button
                    onClick={() => handleToggleFreeze(!isFrozen)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold uppercase transition flex items-center gap-1.5 ${
                      isFrozen
                        ? "bg-emergency-red text-white hover:bg-emergency-red/90"
                        : "bg-surface-container text-emergency-red border border-emergency-red/20 hover:bg-emergency-red/10"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">{isFrozen ? "ac_unit" : "lock"}</span>
                    <span>{isFrozen ? "Unfreeze Funds" : "Freeze Funds"}</span>
                  </button>
                )}
                {canRevert && (
                  <button
                    onClick={handleRevert}
                    className="px-4 py-2 bg-surface-container text-amber-600 border border-amber-500/20 hover:bg-amber-500/10 rounded-xl text-xs font-bold uppercase transition flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">undo</span>
                    <span>Revert Transaction</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Full Lineage Trace Section */}
          <div className="bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-title-md font-bold text-primary">Sovereign Coin Origin Tree (Provenance Trace)</h3>
              <p className="text-xs text-outline mt-0.5">
                Every coin in Mulla has a full provenance tree tracing back to the original minting operation.
              </p>
            </div>

            <div className="font-mono text-xs overflow-x-auto pt-2 max-w-full">
              {renderLineageNode(txDetails)}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
