"use client";

import React from "react";
import { motion } from "framer-motion";

interface BottomBarProps {
  activeTab: "home" | "savings" | "transactions" | "profile";
  setActiveTab: (tab: "home" | "savings" | "transactions" | "profile") => void;
}

export function BottomBar({ activeTab, setActiveTab }: BottomBarProps) {
  const menuItems = [
    {
      id: "home",
      label: "Balances",
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter">
          <rect x="3" y="3" width="7" height="9" />
          <rect x="14" y="3" width="7" height="5" />
          <rect x="14" y="12" width="7" height="9" />
          <rect x="3" y="16" width="7" height="5" />
        </svg>
      )
    },
    {
      id: "savings",
      label: "Savings",
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter">
          <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
          <polyline points="17 6 23 6 23 12" />
        </svg>
      )
    },
    {
      id: "transactions",
      label: "Ledger",
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter">
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      )
    },
    {
      id: "profile",
      label: "Settings",
      icon: (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="square" strokeLinejoin="miter">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      )
    }
  ] as const;

  return (
    <div 
      className="app-bottom-dock" 
      style={{ 
        borderRadius: "var(--radius-full)", 
        border: "1px solid var(--border)",
        background: "rgba(249, 248, 246, 0.95)", 
        backdropFilter: "blur(24px)",
        padding: "6px 16px",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: "16px",
        width: "fit-content",
        position: "fixed",
        bottom: "24px",
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 999,
        boxShadow: "0 8px 32px rgba(19, 78, 72, 0.08)"
      }}
    >
      {menuItems.map((item) => {
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setActiveTab(item.id)}
            style={{
              width: "40px",
              height: "40px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "var(--radius-full)",
              background: "transparent",
              border: "none",
              color: isActive ? "#ffffff" : "var(--text-1)",
              cursor: "pointer",
              position: "relative",
              transition: "color 0.2s"
            }}
          >
            {isActive && (
              <motion.div
                layoutId="active-dock-tab"
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "var(--accent-1)",
                  borderRadius: "var(--radius-full)",
                  zIndex: -1
                }}
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
              />
            )}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
              {item.icon}
            </div>
          </button>
        );
      })}
    </div>
  );
}
