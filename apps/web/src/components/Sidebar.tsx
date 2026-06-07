"use client";

import React from "react";
import { motion } from "framer-motion";

interface SidebarProps {
  user: {
    name: string;
    username: string;
    email: string;
    role: string;
    image: string | null;
  };
  activeTab: "home" | "savings" | "transactions" | "profile";
  setActiveTab: (tab: "home" | "savings" | "transactions" | "profile") => void;
  onLogout: () => void;
  onAvatarClick: () => void;
}

export function Sidebar({
  user,
  activeTab,
  setActiveTab,
  onLogout,
  onAvatarClick,
}: SidebarProps) {
  const menuItems = [
    { id: "home", label: "Accounts & Balances", icon: "💳" },
    { id: "savings", label: "Savings Vault", icon: "📈" },
    { id: "transactions", label: "Activity & Audit Ledger", icon: "📜" },
    { id: "profile", label: "Configuration Settings", icon: "⚙️" },
  ] as const;

  return (
    <motion.aside 
      initial={{ x: -60, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      style={{ 
        width: "280px", 
        borderRight: "1px solid var(--border)", 
        display: "flex", 
        flexDirection: "column", 
        height: "100vh", 
        position: "sticky", 
        top: 0, 
        padding: "32px 24px", 
        background: "rgba(9, 9, 11, 0.6)", 
        backdropFilter: "blur(16px)", 
        flexShrink: 0,
        zIndex: 10
      }}
    >
      {/* Brand Logo with animated glow */}
      <div style={{ marginBottom: "36px", position: "relative" }}>
        <motion.h1 
          className="logo-text" 
          style={{ fontSize: "32px", letterSpacing: "-1.5px", margin: 0, fontWeight: 800 }}
          whileHover={{ scale: 1.02 }}
        >
          Mulla
        </motion.h1>
        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "4px" }}>
          <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--accent-2)" }}></span>
          <span style={{ fontSize: "9px", textTransform: "uppercase", letterSpacing: "1.5px", color: "var(--accent-2)", fontWeight: 700 }}>
            Dual Currency
          </span>
        </div>
      </div>

      {/* User Profile Info Card with spring hover */}
      <motion.div 
        whileHover={{ scale: 1.02, borderColor: "rgba(251, 146, 60, 0.3)" }}
        transition={{ type: "spring", stiffness: 400, damping: 20 }}
        style={{ 
          display: "flex", 
          alignItems: "center", 
          gap: "12px", 
          padding: "14px", 
          background: "var(--bg-1)", 
          border: "1px solid var(--border)", 
          borderRadius: "2px", 
          marginBottom: "32px",
          cursor: "pointer"
        }}
        onClick={onAvatarClick}
      >
        <div style={{ width: "42px", height: "42px", borderRadius: "50%", padding: "1.5px", background: "var(--accent-grad)", flexShrink: 0, position: "relative", overflow: "hidden" }}>
          <div style={{ width: "100%", height: "100%", borderRadius: "50%", background: "var(--bg-0)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", fontWeight: "700", color: "var(--accent-2)", overflow: "hidden" }}>
            {user.image ? <img src={user.image} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : user.name.split(" ").map((n) => n[0]).join("").toUpperCase()}
          </div>
        </div>
        <div style={{ minWidth: 0 }}>
          <h4 style={{ margin: 0, fontSize: "13px", color: "var(--text-0)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 600 }}>
            {user.name}
          </h4>
          <span style={{ fontSize: "11px", color: "var(--text-2)" }}>@{user.username}</span>
        </div>
      </motion.div>

      {/* Navigation Menu with slider animations */}
      <nav style={{ display: "flex", flexDirection: "column", gap: "8px", flex: 1 }}>
        {menuItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`filter-chip ${isActive ? "active" : ""}`}
              style={{ 
                width: "100%", 
                border: "none", 
                display: "flex", 
                alignItems: "center", 
                gap: "12px", 
                padding: "12px 16px", 
                borderRadius: "2px", 
                height: "44px", 
                justifyContent: "flex-start", 
                cursor: "pointer",
                position: "relative",
                transition: "color 0.2s ease"
              }}
            >
              {isActive && (
                <motion.div
                  layoutId="active-tab-indicator"
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: 0,
                    bottom: 0,
                    background: "rgba(255, 255, 255, 0.03)",
                    borderLeft: "2.5px solid var(--accent-2)",
                    borderRadius: "2px",
                    zIndex: -1
                  }}
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <span style={{ fontSize: "16px" }}>{item.icon}</span>
              <span style={{ fontWeight: isActive ? 600 : 500 }}>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Rate ticker with animate pulsar */}
      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        style={{ 
          padding: "16px", 
          border: "1px solid var(--border)", 
          background: "rgba(255,255,255,0.02)", 
          borderRadius: "2px", 
          marginBottom: "20px" 
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "10px", color: "var(--text-2)", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.5px" }}>
          <span>Market Swap Rate</span>
          <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
            <motion.span 
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--green)" }}
            />
            <span style={{ color: "var(--green)" }}>LIVE</span>
          </div>
        </div>
        <div style={{ fontSize: "16px", fontWeight: "800", fontFamily: "var(--font-mono)", color: "var(--text-0)", marginTop: "6px" }}>
          1 USD = 130.00 KES
        </div>
      </motion.div>

      <motion.a
        href="http://localhost:3000/api/admin-bridge?callback=http://localhost:3001"
        className="sheet-btn secondary"
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        style={{ 
          display: "flex", 
          textDecoration: "none", 
          alignItems: "center", 
          justifyContent: "center", 
          fontSize: "12px", 
          height: "38px", 
          marginBottom: "8px", 
          borderRadius: "2px",
          background: "var(--accent-wash)",
          borderColor: "rgba(251, 146, 60, 0.2)"
        }}
      >
        💼 Business Dashboard
      </motion.a>

      {user.role === "admin" && (
        <motion.a
          href="http://localhost:3000/api/admin-bridge?callback=http://localhost:3003"
          className="sheet-btn secondary"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          style={{ 
            display: "flex", 
            textDecoration: "none", 
            alignItems: "center", 
            justifyContent: "center", 
            fontSize: "12px", 
            height: "38px", 
            marginBottom: "8px", 
            borderRadius: "2px",
            background: "rgba(168, 85, 247, 0.1)",
            borderColor: "rgba(168, 85, 247, 0.2)"
          }}
        >
          👑 Sovereign Admin Console
        </motion.a>
      )}

      {/* Logout button */}
      <motion.button
        onClick={onLogout}
        whileHover={{ scale: 1.02, backgroundColor: "rgba(239, 68, 68, 0.05)", color: "var(--red)", borderColor: "rgba(239, 68, 68, 0.2)" }}
        whileTap={{ scale: 0.98 }}
        className="sheet-btn secondary"
        style={{ width: "100%", fontSize: "12px", height: "38px", borderRadius: "2px" }}
      >
        Sign Out
      </motion.button>
    </motion.aside>
  );
}
