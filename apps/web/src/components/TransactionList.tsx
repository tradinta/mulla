"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Transaction {
  id: string;
  refNumber: string | null;
  type: string;
  senderUsername: string;
  receiverUsername: string;
  amount: number;
  fee: number;
  currency: string;
  status: string;
  note: string | null;
  createdAt: string;
  metadata: string | null;
}

interface TransactionListProps {
  transactions: Transaction[];
  currentUsername: string;
  onSelectTransaction: (tx: Transaction) => void;
  onExploreTxid: (txid: string) => void;
  minimal?: boolean;
}

export function TransactionList({
  transactions,
  currentUsername,
  onSelectTransaction,
  onExploreTxid,
  minimal,
}: TransactionListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const filtered = transactions.filter((tx) => {
    const matchesSearch =
      tx.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (tx.refNumber && tx.refNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (tx.note && tx.note.toLowerCase().includes(searchTerm.toLowerCase())) ||
      tx.senderUsername.toLowerCase().includes(searchTerm.toLowerCase()) ||
      tx.receiverUsername.toLowerCase().includes(searchTerm.toLowerCase());

    if (!matchesSearch) return false;
    if (typeFilter === "all") return true;
    return tx.type.toLowerCase() === typeFilter.toLowerCase();
  });

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.03
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 8 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 400, damping: 28 } }
  };

  if (minimal) {
    const displayTxs = transactions.slice(0, 5);
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "8px", width: "100%" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: "11px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", color: "var(--text-1)" }}>Recent Activity</span>
        </div>
        
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          {displayTxs.length > 0 ? (
            displayTxs.map((tx) => {
              const isSender = tx.senderUsername === currentUsername;
              const isMint = tx.type === "MINT";
              const isCredit = tx.type === "CREDIT";
              const isDebit = tx.type === "DEBIT";
              const txCurrency = tx.currency || "KES";
              const amountStr = tx.amount.toFixed(2);
              
              let flowType: "sent" | "received" | "added" | "saved" = "sent";
              let summaryText = "";
              let iconSvg = (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                  <line x1="7" y1="17" x2="17" y2="7"></line>
                  <polyline points="7 7 17 7 17 17"></polyline>
                </svg>
              );

              if (tx.type === "CASH_OUT") {
                summaryText = `Withdrew ${amountStr} ${txCurrency}`;
                flowType = "sent";
              } else if (tx.type === "TRANSFER") {
                if (isSender) {
                  summaryText = `Sent ${amountStr} ${txCurrency} to @${tx.receiverUsername}`;
                  flowType = "sent";
                } else {
                  summaryText = `Received ${amountStr} ${txCurrency} from @${tx.senderUsername}`;
                  flowType = "received";
                  iconSvg = (
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                      <line x1="17" y1="7" x2="7" y2="17"></line>
                      <polyline points="17 17 7 17 7 7"></polyline>
                    </svg>
                  );
                }
              } else if (tx.type === "SWAP") {
                summaryText = `Swapped currency`;
                flowType = "added";
                iconSvg = (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                    <polyline points="17 1 21 5 17 9"></polyline>
                    <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
                    <polyline points="7 23 3 19 7 15"></polyline>
                    <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
                  </svg>
                );
              } else if (tx.type === "SAVINGS_DEPOSIT") {
                summaryText = `Saved ${amountStr} ${txCurrency}`;
                flowType = "saved";
                iconSvg = (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                    <line x1="12" y1="5" x2="12" y2="19"></line>
                    <polyline points="19 12 12 19 5 12"></polyline>
                  </svg>
                );
              } else if (tx.type === "SAVINGS_WITHDRAW" || tx.type === "SAVINGS_CLAIM") {
                summaryText = `Withdrew ${amountStr} ${txCurrency} from Savings`;
                flowType = "saved";
                iconSvg = (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                    <line x1="12" y1="19" x2="12" y2="5"></line>
                    <polyline points="5 12 12 5 19 12"></polyline>
                  </svg>
                );
              } else if (isMint || isCredit) {
                summaryText = `Deposited ${amountStr} ${txCurrency}`;
                flowType = "received";
                iconSvg = (
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                    <line x1="17" y1="7" x2="7" y2="17"></line>
                    <polyline points="17 17 7 17 7 7"></polyline>
                  </svg>
                );
              } else if (isDebit) {
                summaryText = `Debited ${amountStr} ${txCurrency}`;
                flowType = "sent";
              } else {
                summaryText = `${tx.type} ${amountStr} ${txCurrency}`;
              }

              return (
                <div
                  key={tx.id}
                  onClick={() => onSelectTransaction(tx)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 12px",
                    background: "#ffffff",
                    borderRadius: "var(--radius)",
                    border: "1px solid var(--border)",
                    cursor: "pointer",
                    fontSize: "12px",
                    fontWeight: "500",
                    color: "var(--text-0)"
                  }}
                  className="transaction-card"
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div className={`transaction-icon-box tx-icon-${flowType}`} style={{ borderRadius: "var(--radius-full)", width: "28px", height: "28px" }}>
                      {iconSvg}
                    </div>
                    <span>{summaryText}</span>
                  </div>
                  <span style={{ fontSize: "10px", color: "var(--text-2)", fontFamily: "var(--font-mono)" }}>
                    {new Date(tx.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                  </span>
                </div>
              );
            })
          ) : (
            <div style={{ textAlign: "center", padding: "20px", color: "var(--text-2)", fontSize: "11px", border: "1px solid var(--border)", background: "#ffffff", borderRadius: "var(--radius)" }}>
              No transactions yet.
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px", width: "100%" }}>
      {/* Header and Controls */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        <span style={{ fontSize: "11px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", color: "var(--text-1)" }}>Activity Ledger</span>
        
        <div style={{ display: "flex", gap: "4px" }}>
          {["all", "transfer", "savings_deposit", "swap"].map((f) => (
            <button
              key={f}
              onClick={() => setTypeFilter(f)}
              className={`filter-chip ${typeFilter === f ? "active" : ""}`}
              style={{ padding: "4px 8px", fontSize: "10px", border: "1px solid var(--border)", cursor: "pointer", borderRadius: "var(--radius-xl)", textTransform: "uppercase" }}
            >
              {f === "savings_deposit" ? "Saved" : f === "all" ? "All" : f}
            </button>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="search-input-wrapper" style={{ borderRadius: "var(--radius)", border: "1px solid var(--border)", background: "var(--bg-1)" }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter" style={{ color: "var(--text-2)", flexShrink: 0 }}>
          <circle cx="11" cy="11" r="8"></circle>
          <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
        </svg>
        <input
          type="text"
          placeholder="Search ledger receipts..."
          className="search-input"
          style={{ fontSize: "12px" }}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Transaction Scroll Box */}
      <div className="transactions-list" style={{ maxHeight: "350px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "4px" }}>
        <AnimatePresence mode="popLayout">
          <motion.div
            key={typeFilter + "-" + searchTerm}
            variants={containerVariants}
            initial="hidden"
            animate="show"
            style={{ display: "flex", flexDirection: "column", gap: "4px" }}
          >
            {filtered.length > 0 ? (
              filtered.map((tx) => {
                const isSender = tx.senderUsername === currentUsername;
                const isMint = tx.type === "MINT";
                const isCredit = tx.type === "CREDIT";
                const isDebit = tx.type === "DEBIT";
                const txCurrency = tx.currency || "KES";

                let flowType: "sent" | "received" | "added" | "saved" = "sent";
                let amtPrefix = "-";
                let iconSvg = (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                    <line x1="7" y1="17" x2="17" y2="7"></line>
                    <polyline points="7 7 17 7 17 17"></polyline>
                  </svg>
                );

                if (isMint || isCredit) {
                  flowType = "received";
                  amtPrefix = "+";
                  iconSvg = (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                      <line x1="17" y1="7" x2="7" y2="17"></line>
                      <polyline points="17 17 7 17 7 7"></polyline>
                    </svg>
                  );
                } else if (isDebit) {
                  flowType = "sent";
                  amtPrefix = "-";
                } else if (tx.type.includes("SAVINGS")) {
                  flowType = "saved";
                  amtPrefix = tx.type === "SAVINGS_DEPOSIT" ? "-" : "+";
                  iconSvg = (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                      <line x1="12" y1="5" x2="12" y2="19"></line>
                      <polyline points="19 12 12 19 5 12"></polyline>
                    </svg>
                  );
                } else if (tx.type === "SWAP") {
                  flowType = "added";
                  amtPrefix = "";
                  iconSvg = (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                      <polyline points="17 1 21 5 17 9"></polyline>
                      <path d="M3 11V9a4 4 0 0 1 4-4h14"></path>
                      <polyline points="7 23 3 19 7 15"></polyline>
                      <path d="M21 13v2a4 4 0 0 1-4 4H3"></path>
                    </svg>
                  );
                } else if (!isSender) {
                  flowType = "received";
                  amtPrefix = "+";
                  iconSvg = (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                      <line x1="17" y1="7" x2="7" y2="17"></line>
                      <polyline points="17 17 7 17 7 7"></polyline>
                    </svg>
                  );
                }

                return (
                  <motion.div
                    key={tx.id}
                    variants={itemVariants}
                    layout="position"
                    onClick={() => onSelectTransaction(tx)}
                    whileHover={{ 
                      x: 2, 
                      backgroundColor: "var(--bg-hover)", 
                      borderColor: "var(--accent-1)" 
                    }}
                    className="transaction-card"
                    style={{ 
                      borderRadius: "var(--radius)", 
                      padding: "10px 12px", 
                      border: "1px solid var(--border)", 
                      background: "var(--bg-1)",
                      cursor: "pointer",
                      transition: "border-color 0.2s, background-color 0.2s"
                    }}
                  >
                    <div className="transaction-info">
                      <div className={`transaction-icon-box tx-icon-${flowType}`} style={{ borderRadius: "var(--radius-full)", width: "30px", height: "30px" }}>
                        {iconSvg}
                      </div>
                      
                      <div className="transaction-meta">
                        <span className="transaction-title" style={{ fontSize: "12px", fontWeight: "600" }}>
                          {tx.type === "SWAP" ? (
                            `Currency Swap`
                          ) : (
                            `${tx.type} ${isSender ? `to @${tx.receiverUsername}` : `from @${tx.senderUsername}`}`
                          )}
                        </span>
                        <span className="transaction-date" style={{ fontFamily: "var(--font-mono)", fontSize: "9px", color: "var(--text-2)" }}>
                          {new Date(tx.createdAt).toLocaleDateString()} &bull;{" "}
                          <span 
                            onClick={(e) => {
                              e.stopPropagation();
                              onExploreTxid(tx.id);
                            }}
                            style={{ cursor: "pointer", textDecoration: "underline", color: "var(--accent-1)" }}
                          >
                            Ref: {tx.refNumber || tx.id.substring(0, 8)}
                          </span>
                        </span>
                        {tx.note && (
                          <span style={{ fontSize: "10px", color: "var(--text-1)", fontStyle: "italic", marginTop: "1px" }}>
                            "{tx.note}"
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="transaction-amount-col">
                      <span className={`transaction-amount ${flowType}`} style={{ fontSize: "12px", fontWeight: "700" }}>
                        {tx.type === "SWAP" ? (
                          <span style={{ color: "var(--text-1)" }}>Swap complete</span>
                        ) : (
                          `${amtPrefix}${tx.amount.toFixed(2)} ${txCurrency}`
                        )}
                      </span>
                      {tx.fee > 0 && (
                        <span style={{ fontSize: "8px", color: "var(--text-2)", fontFamily: "var(--font-mono)" }}>
                          (Fee: {tx.fee.toFixed(2)} {txCurrency})
                        </span>
                      )}
                      <span className="transaction-status-badge" style={{ backgroundColor: "rgba(0, 81, 39, 0.04)", color: "var(--green)", fontSize: "8px", padding: "1px 6px", borderRadius: "var(--radius-xl)", border: "1px solid rgba(0, 81, 39, 0.15)", fontWeight: "600" }}>
                        {tx.status}
                      </span>
                    </div>
                  </motion.div>
                );
              })
            ) : (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="link-card-form" 
                style={{ textAlign: "center", padding: "30px", color: "var(--text-2)", fontSize: "11px", border: "1px solid var(--border)", background: "var(--bg-1)", borderRadius: "var(--radius)" }}
              >
                No receipts matched filters
              </motion.div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
