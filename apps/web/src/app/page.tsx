"use client";

import React, { useState, useEffect, useRef } from "react";
import { authClient } from "@/lib/auth-client";
import { AuthScreen } from "../components/AuthScreen";
import { BottomBar } from "../components/BottomBar";
import { BalanceCards } from "../components/BalanceCards";
import { TransactionList } from "../components/TransactionList";
import { TransactionHistoryPanel } from "../components/TransactionHistoryPanel";
import { SavingsPanel } from "../components/SavingsPanel";
import { ConfigurationPanel } from "../components/ConfigurationPanel";
import { SendMoneyForm } from "../components/SendMoneyForm";
import { SwapForm } from "../components/SwapForm";
import { ExplorerModal } from "../components/ExplorerModal";
import { motion, AnimatePresence } from "framer-motion";
import { io } from "socket.io-client";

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

interface User {
  id: string;
  name: string;
  email: string;
  username: string;
  balance: number;
  savings: number;
  balanceUSD: number;
  savingsUSD: number;
  role: string;
  isSuspended: boolean;
  overdraftLimit: number;
  image: string | null;
}

export default function WalletApp() {
  const [authLoading, setAuthLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  
  // App navigation tabs: balances, savings, transactions, settings
  const [activeTab, setActiveTab] = useState<"home" | "savings" | "transactions" | "profile">("home");

  // Form modals state
  const [isSendOpen, setIsSendOpen] = useState(false);
  const [isSwapOpen, setIsSwapOpen] = useState(false);

  // Global overlay messages
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState("");
  const [successData, setSuccessData] = useState<{
    title: string;
    desc: string;
    amount: string;
    recipient?: string;
    refId: string;
  } | null>(null);

  // Toast notification alerts
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  // Confirmation Modals configurations
  const [confirmConfig, setConfirmConfig] = useState<{ title: string; desc: string; onConfirm: () => void } | null>(null);

  // Selected audit / details modal
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  
  // Ledger Block Explorer
  const [isExplorerOpen, setIsExplorerOpen] = useState(false);
  const [explorerQueryId, setExplorerQueryId] = useState("");

  // Daily limit
  const [dailyLimit, setDailyLimit] = useState<number>(5000);

  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadUserData();
    if (typeof window !== "undefined") {
      const savedLimit = localStorage.getItem("mulla_daily_limit");
      if (savedLimit) {
        setDailyLimit(parseFloat(savedLimit));
      }
    }
  }, []);

  useEffect(() => {
    if (!user) return;

    const socket = io("http://localhost:3005", {
      withCredentials: true,
      transports: ["websocket", "polling"]
    });

    socket.on("connect", () => {
      console.log("Customer WebSocket connected:", socket.id);
    });

    socket.on("user_alert", (data: any) => {
      console.log("Customer real-time update received:", data);
      loadUserData();
      if (data && data.message) {
        showToast(data.message, data.type === "error" ? "error" : "success");
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [user?.username]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const showToast = (message: string, type: "success" | "error" | "info" = "info") => {
    setToast({ message, type });
  };

  const triggerConfirm = (cfg: { title: string; desc: string; onConfirm: () => void }) => {
    setConfirmConfig(cfg);
  };

  const loadUserData = async () => {
    try {
      const res = await fetch("/api/user");
      if (res.status === 401) {
        setUser(null);
        setAuthLoading(false);
        return;
      }
      const data = await res.json();
      if (data.authenticated) {
        setUser(data.user);
        setTransactions(data.transactions);
      } else {
        setUser(null);
      }
    } catch (err) {
      console.error("Failed to load user info:", err);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    setIsLoading(true);
    setLoadingText("Signing out...");
    try {
      await authClient.signOut();
      setUser(null);
      setTransactions([]);
      setActiveTab("home");
      showToast("Signed out successfully", "success");
    } catch (err) {
      console.error("Sign out error:", err);
      showToast("Sign out failed", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRevertTransaction = async (txid: string) => {
    if (!confirm("Are you sure you want to self-revert this transfer? The funds will be returned immediately.")) {
      return;
    }
    
    setIsLoading(true);
    setLoadingText("Reversing transfer...");
    try {
      const res = await fetch("/api/transfer/revert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ txid })
      });
      const data = await res.json();
      if (data.success) {
        showToast("Transfer reversed successfully!", "success");
        setSelectedTransaction(null);
        await loadUserData();
      } else {
        showToast("Reversal failed: " + (data.error || "Unknown error"), "error");
      }
    } catch (err: any) {
      showToast("Error reverting transaction: " + err.message, "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsLoading(true);
    setLoadingText("Uploading photo...");
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/avatar", { method: "POST", body: form });
      if (res.ok) {
        await loadUserData();
        showToast("Profile photo uploaded successfully", "success");
      } else {
        showToast("Photo upload failed", "error");
      }
    } catch (err) {
      console.error(err);
      showToast("Network error during photo upload", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const getAmtSpentToday = () => {
    const today = new Date().toDateString();
    return transactions
      .filter((tx) => {
        const isSentTransfer = tx.senderUsername === user?.username && tx.type === "TRANSFER";
        const isCashOut = tx.type === "CASH_OUT";
        const isToday = new Date(tx.createdAt).toDateString() === today;
        return (isSentTransfer || isCashOut) && isToday && tx.status === "SUCCESS";
      })
      .reduce((sum, tx) => sum + tx.amount, 0);
  };

  const handleExploreTxid = (txid: string) => {
    setExplorerQueryId(txid);
    setIsExplorerOpen(true);
  };

  if (authLoading) {
    return (
      <div className="loading-overlay" style={{ background: "var(--bg-0)", position: "fixed" }}>
        <div className="spinner"></div>
        <span className="loading-text">Synchronizing Ledger Node...</span>
      </div>
    );
  }

  // Not authenticated
  if (!user) {
    return (
      <AuthScreen
        onAuthSuccess={loadUserData}
        isLoading={isLoading}
        setIsLoading={setIsLoading}
        loadingText={loadingText}
        setLoadingText={setLoadingText}
      />
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-0)", position: "relative", overflowX: "hidden", display: "flex", flexDirection: "column" }}>
      
      {/* Toast Alert Notification Banner */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            style={{ 
              position: "fixed", 
              top: "24px", 
              left: "50%", 
              x: "-50%", 
              zIndex: 10003, 
              width: "calc(100% - 32px)", 
              maxWidth: "380px" 
            }}
          >
            <div 
              style={{ 
                borderRadius: "var(--radius)", 
                border: "1px solid var(--border)", 
                background: "#ffffff", 
                padding: "12px 16px", 
                display: "flex", 
                alignItems: "center", 
                justifyContent: "space-between",
                gap: "12px",
                boxShadow: toast.type === "success" 
                  ? "0 4px 12px rgba(39, 174, 96, 0.08)" 
                  : toast.type === "error" 
                  ? "0 4px 12px rgba(192, 57, 43, 0.08)" 
                  : "0 4px 12px rgba(19, 78, 72, 0.08)"
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                {toast.type === "success" ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--green)" strokeWidth="3" strokeLinecap="square" strokeLinejoin="miter">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                ) : toast.type === "error" ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--red)" strokeWidth="3" strokeLinecap="square" strokeLinejoin="miter">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-1)" strokeWidth="3" strokeLinecap="square" strokeLinejoin="miter">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="16" x2="12" y2="12"></line>
                    <line x1="12" y1="8" x2="12.01" y2="8"></line>
                  </svg>
                )}
                <span style={{ fontSize: "12px", color: "var(--text-0)", fontWeight: "500" }}>{toast.message}</span>
              </div>
              <button 
                onClick={() => setToast(null)} 
                style={{ background: "none", border: "none", color: "var(--text-2)", fontSize: "12px", cursor: "pointer", padding: 0 }}
              >
                ✕
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Custom Confirmation Modal */}
      <AnimatePresence>
        {confirmConfig && (
          <div 
            className="sheet-overlay" 
            style={{ zIndex: 10002, display: "flex", justifyContent: "center", alignItems: "center", padding: "16px" }}
            onClick={() => setConfirmConfig(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              className="sheet-content"
              onClick={(e) => e.stopPropagation()}
              style={{ width: "100%", maxWidth: "400px", borderRadius: "var(--radius-lg)", border: "1px solid var(--border)", background: "#ffffff", padding: "20px" }}
            >
              <h3 style={{ textTransform: "uppercase", fontSize: "11px", letterSpacing: "1px", color: "var(--text-1)", margin: "0 0 8px 0" }}>
                {confirmConfig.title}
              </h3>
              <p style={{ fontSize: "12px", color: "var(--text-2)", margin: "0 0 20px 0", lineHeight: "1.5" }}>
                {confirmConfig.desc}
              </p>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  onClick={() => setConfirmConfig(null)}
                  className="sheet-btn secondary"
                  style={{ flex: 1, height: "36px", borderRadius: "var(--radius)", fontSize: "12px" }}
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    confirmConfig.onConfirm();
                    setConfirmConfig(null);
                  }}
                  className="sheet-btn primary"
                  style={{ flex: 1, height: "36px", borderRadius: "var(--radius)", fontSize: "12px" }}
                >
                  Confirm
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Dynamic Actions Loader */}
      <AnimatePresence>
        {isLoading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="loading-overlay"
          >
            <div className="spinner"></div>
            <span className="loading-text">{loadingText}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SUCCESS OVERLAY */}
      <AnimatePresence>
        {successData && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="success-screen-overlay"
            style={{ zIndex: 9999, background: "var(--bg-0)" }}
          >
            <motion.div
              initial={{ scale: 0.95, y: 10 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 10 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              style={{ width: "100%", maxWidth: "400px", background: "#ffffff", border: "1px solid var(--border)", padding: "24px", textAlign: "center", position: "relative", borderRadius: "var(--radius-lg)" }}
            >
              <div className="success-icon-box" style={{ borderRadius: "var(--radius-full)", border: "1px solid var(--green)", margin: "0 auto 16px" }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </div>
              <h2 className="success-title" style={{ fontSize: "16px", textTransform: "uppercase", letterSpacing: "0.5px" }}>{successData.title}</h2>
              <p className="success-desc" style={{ fontSize: "12px", color: "var(--text-1)", marginTop: "6px" }}>{successData.desc}</p>
              
              <div className="success-details-card" style={{ borderRadius: "var(--radius)", border: "1px solid var(--border)", background: "var(--bg-1)", marginTop: "16px" }}>
                <div className="success-details-row">
                  <span className="success-details-lbl">Transacted Value</span>
                  <strong className="success-details-val amount" style={{ color: "var(--accent-1)" }}>{successData.amount}</strong>
                </div>
                {successData.recipient && (
                  <div className="success-details-row">
                    <span className="success-details-lbl">Recipient</span>
                    <strong className="success-details-val">{successData.recipient}</strong>
                  </div>
                )}
                <div className="success-details-row">
                  <span className="success-details-lbl">Reference Number</span>
                  <strong className="success-details-val" style={{ fontFamily: "var(--font-mono)", fontSize: "11px" }}>{successData.refId}</strong>
                </div>
              </div>

              <button
                onClick={() => setSuccessData(null)}
                className="success-done-btn"
                style={{ borderRadius: "var(--radius)", width: "100%", height: "40px", marginTop: "16px" }}
              >
                Dismiss Receipt
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Explorer Modal overlay */}
      {isExplorerOpen && (
        <ExplorerModal onClose={() => setIsExplorerOpen(false)} />
      )}

      {/* Centered Main View Container: Max Width 520px for high-end focused layout */}
      <main style={{ flex: 1, width: "100%", maxWidth: "520px", margin: "0 auto", padding: "24px 16px 120px 16px", display: "flex", flexDirection: "column", gap: "24px" }}>
        
        {/* Simple Header */}
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border)", paddingBottom: "16px" }}>
          <div>
            <h1 className="logo-text" style={{ fontSize: "20px", margin: 0, textTransform: "uppercase", letterSpacing: "-0.5px" }}>Mulla</h1>
            <span style={{ fontSize: "10px", color: "var(--text-2)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              {user.isSuspended ? "Node suspended" : "Node active"}
            </span>
          </div>

          <div style={{ display: "flex", gap: "6px" }}>
            <button
              onClick={() => setIsExplorerOpen(true)}
              className="filter-chip"
              style={{ padding: "6px 12px", fontSize: "10px", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}
            >
              Verify
            </button>
            <button
              onClick={async () => {
                await loadUserData();
                showToast("System balances synchronized", "info");
              }}
              className="filter-chip"
              style={{ padding: "6px 12px", fontSize: "10px", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}
            >
              Refresh
            </button>
          </div>
        </header>

        {/* Primary Page Views switcher based on active bottom dock tab */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            style={{ width: "100%", display: "flex", flexDirection: "column", gap: "20px" }}
          >
            {activeTab === "home" && (
              <>
                <BalanceCards
                  balanceKES={user.balance}
                  savingsKES={user.savings}
                  balanceUSD={user.balanceUSD}
                  savingsUSD={user.savingsUSD}
                  overdraftLimit={user.overdraftLimit}
                />

                {/* Quick Action Buttons */}
                <div style={{ display: "flex", gap: "8px", width: "100%" }}>
                  <button 
                    onClick={() => setIsSendOpen(true)} 
                    className="sheet-btn primary" 
                    style={{ flex: 1, height: "40px", borderRadius: "var(--radius)", fontSize: "12px", textTransform: "uppercase", fontWeight: "700" }}
                  >
                    Send
                  </button>
                  <button 
                    onClick={() => setIsSwapOpen(true)} 
                    className="sheet-btn secondary" 
                    style={{ flex: 1, height: "40px", borderRadius: "var(--radius)", fontSize: "12px", textTransform: "uppercase", fontWeight: "700" }}
                  >
                    Convert
                  </button>
                </div>
                
                <TransactionList
                  transactions={transactions}
                  currentUsername={user.username}
                  onSelectTransaction={setSelectedTransaction}
                  onExploreTxid={handleExploreTxid}
                  minimal={true}
                />
              </>
            )}

            {activeTab === "savings" && (
              <SavingsPanel
                savingsKES={user.savings}
                balanceKES={user.balance}
                savingsUSD={user.savingsUSD}
                balanceUSD={user.balanceUSD}
                onSavingsSuccess={loadUserData}
                setIsLoading={setIsLoading}
                setLoadingText={setLoadingText}
                setSuccessData={setSuccessData}
              />
            )}

            {activeTab === "transactions" && (
              <TransactionHistoryPanel
                transactions={transactions}
                currentUsername={user.username}
                onSelectTransaction={setSelectedTransaction}
                onExploreTxid={handleExploreTxid}
              />
            )}

            {activeTab === "profile" && (
              <ConfigurationPanel
                user={user}
                dailyLimit={dailyLimit}
                setDailyLimit={setDailyLimit}
                avatarInputRef={avatarInputRef}
                onAvatarUpload={handleAvatarUpload}
                onLogout={handleLogout}
                showToast={showToast}
                triggerConfirm={triggerConfirm}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Slide-over Drawers for Actions */}
      <AnimatePresence>
        {isSendOpen && (
          <div className="sheet-overlay" style={{ zIndex: 1000 }} onClick={() => setIsSendOpen(false)}>
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              style={{ width: "100%", maxWidth: "480px", background: "#ffffff", borderTop: "1px solid var(--border)", position: "fixed", bottom: 0, padding: "20px 16px 40px 16px", borderRadius: "var(--radius-lg) var(--radius-lg) 0 0" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <span style={{ fontSize: "11px", fontWeight: "700", textTransform: "uppercase", color: "var(--text-1)" }}>Send Funds</span>
                <button onClick={() => setIsSendOpen(false)} style={{ color: "var(--text-2)", fontSize: "14px" }}>✕</button>
              </div>
              <SendMoneyForm
                balanceKES={user.balance}
                balanceUSD={user.balanceUSD}
                dailyLimit={dailyLimit}
                amountSpentToday={getAmtSpentToday()}
                onTransferSuccess={() => {
                  loadUserData();
                  setIsSendOpen(false);
                  showToast("Funds sent successfully", "success");
                }}
                setIsLoading={setIsLoading}
                setLoadingText={setLoadingText}
                setSuccessData={setSuccessData}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSwapOpen && (
          <div className="sheet-overlay" style={{ zIndex: 1000 }} onClick={() => setIsSwapOpen(false)}>
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
              style={{ width: "100%", maxWidth: "480px", background: "#ffffff", borderTop: "1px solid var(--border)", position: "fixed", bottom: 0, padding: "20px 16px 40px 16px", borderRadius: "var(--radius-lg) var(--radius-lg) 0 0" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <span style={{ fontSize: "11px", fontWeight: "700", textTransform: "uppercase", color: "var(--text-1)" }}>Convert Currency</span>
                <button onClick={() => setIsSwapOpen(false)} style={{ color: "var(--text-2)", fontSize: "14px" }}>✕</button>
              </div>
              <SwapForm
                balanceKES={user.balance}
                balanceUSD={user.balanceUSD}
                onSwapSuccess={() => {
                  loadUserData();
                  setIsSwapOpen(false);
                  showToast("Currency conversion successful", "success");
                }}
                setIsLoading={setIsLoading}
                setLoadingText={setLoadingText}
                setSuccessData={setSuccessData}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Selected Transaction detail modal popup (replacing sidepanel) */}
      <AnimatePresence>
        {selectedTransaction && (
          <div 
            className="sheet-overlay" 
            style={{ zIndex: 1001, display: "flex", justifyContent: "center", alignItems: "center", padding: "16px" }}
            onClick={() => setSelectedTransaction(null)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              className="sheet-content" 
              onClick={(e) => e.stopPropagation()} 
              style={{ width: "100%", maxWidth: "450px", borderRadius: "var(--radius-lg)", border: "1px solid var(--border)", background: "#ffffff", padding: "20px", position: "relative" }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                <span style={{ fontSize: "10px", letterSpacing: "1px", textTransform: "uppercase", color: "var(--text-2)" }}>Receipt Audit</span>
                <button onClick={() => setSelectedTransaction(null)} style={{ background: "none", border: "none", color: "var(--text-2)", fontSize: "14px", cursor: "pointer" }}>✕</button>
              </div>

              <div style={{ textAlign: "center", marginBottom: "20px", borderBottom: "1px solid var(--border)", paddingBottom: "16px" }}>
                <span style={{ fontSize: "9px", textTransform: "uppercase", color: "var(--text-2)", display: "block" }}>Transacted Value</span>
                <div style={{ color: "var(--accent-1)", fontWeight: "800", fontSize: "28px", fontFamily: "var(--font-mono)", marginTop: "4px" }}>
                  {selectedTransaction.amount.toFixed(2)} {selectedTransaction.currency || "KES"}
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px", borderRadius: "var(--radius)", background: "var(--bg-1)", border: "1px solid var(--border)", padding: "14px", marginBottom: "16px" }}>
                
                {/* DISPLAY TXID PROMINENTLY */}
                <div style={{ display: "flex", flexDirection: "column", gap: "4px", borderBottom: "1px solid var(--border)", paddingBottom: "8px" }}>
                  <span style={{ fontSize: "9px", color: "var(--text-2)", textTransform: "uppercase" }}>Transaction Identifier (TXID)</span>
                  <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                    <code style={{ fontSize: "11px", fontFamily: "var(--font-mono)", wordBreak: "break-all", color: "var(--text-0)", flex: 1 }}>
                      {selectedTransaction.id}
                    </code>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(selectedTransaction.id);
                        showToast("TXID copied to clipboard", "success");
                      }}
                      className="filter-chip"
                      style={{ padding: "2px 8px", fontSize: "9px", border: "1px solid var(--border)", borderRadius: "var(--radius)", flexShrink: 0 }}
                    >
                      Copy
                    </button>
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                  <span style={{ color: "var(--text-2)" }}>Status</span>
                  <span style={{ color: "var(--green)", fontWeight: "bold" }}>{selectedTransaction.status}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                  <span style={{ color: "var(--text-2)" }}>Protocol Fee</span>
                  <span style={{ fontFamily: "var(--font-mono)", color: "var(--text-1)" }}>{selectedTransaction.fee.toFixed(2)} {selectedTransaction.currency || "KES"}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                  <span style={{ color: "var(--text-2)" }}>Type</span>
                  <span>{selectedTransaction.type}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                  <span style={{ color: "var(--text-2)" }}>Sender</span>
                  <span style={{ color: "var(--accent-1)" }}>@{selectedTransaction.senderUsername}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                  <span style={{ color: "var(--text-2)" }}>Receiver</span>
                  <span style={{ color: "var(--accent-1)" }}>@{selectedTransaction.receiverUsername}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                  <span style={{ color: "var(--text-2)" }}>Timestamp</span>
                  <span>{new Date(selectedTransaction.createdAt).toLocaleString()}</span>
                </div>
                {selectedTransaction.note && (
                  <div style={{ display: "flex", flexDirection: "column", gap: "2px", borderTop: "1px solid var(--border)", paddingTop: "8px", marginTop: "4px" }}>
                    <span style={{ fontSize: "9px", color: "var(--text-2)", textTransform: "uppercase" }}>Memo</span>
                    <span style={{ fontStyle: "italic", fontSize: "12px", color: "var(--text-1)" }}>"{selectedTransaction.note}"</span>
                  </div>
                )}
              </div>

              {selectedTransaction.type === "TRANSFER" &&
               selectedTransaction.senderUsername === user?.username &&
               selectedTransaction.status === "SUCCESS" &&
               !selectedTransaction.metadata?.includes('"reverted":true') &&
               (new Date().getTime() - new Date(selectedTransaction.createdAt).getTime()) < 5 * 60 * 1000 && (
                <button
                  onClick={() => handleRevertTransaction(selectedTransaction.id)}
                  className="sheet-btn"
                  style={{ width: "100%", height: "40px", borderRadius: "var(--radius)", backgroundColor: "var(--red)", color: "#ffffff", border: "none", marginBottom: "8px", fontWeight: "bold", cursor: "pointer" }}
                >
                  Revert Transfer (F&F)
                </button>
              )}

              <button
                onClick={() => {
                  setSelectedTransaction(null);
                  handleExploreTxid(selectedTransaction.id);
                }}
                className="sheet-btn primary"
                style={{ width: "100%", height: "40px", borderRadius: "var(--radius)" }}
              >
                Verify Blockchain Block
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating bottom navigation bar */}
      <BottomBar activeTab={activeTab} setActiveTab={setActiveTab} />

    </div>
  );
}
