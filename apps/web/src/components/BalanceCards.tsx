"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface BalanceCardsProps {
  balanceKES: number;
  savingsKES: number;
  balanceUSD: number;
  savingsUSD: number;
  overdraftLimit: number;
}

export function BalanceCards({
  balanceKES,
  savingsKES,
  balanceUSD,
  savingsUSD,
  overdraftLimit,
}: BalanceCardsProps) {
  const [isVisible, setIsVisible] = useState(true);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px", width: "100%" }}>
      {/* Header with visibility toggle */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: "11px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", color: "var(--text-1)" }}>Balances</span>
        <button
          onClick={() => setIsVisible(!isVisible)}
          className="filter-chip"
          style={{ padding: "4px 10px", fontSize: "10px", border: "1px solid var(--border)", cursor: "pointer", borderRadius: "var(--radius)", display: "flex", alignItems: "center", gap: "6px" }}
        >
          {isVisible ? (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                <line x1="1" y1="1" x2="23" y2="23"></line>
              </svg>
              <span>Hide</span>
            </>
          ) : (
            <>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="square" strokeLinejoin="miter">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
              <span>Show</span>
            </>
          )}
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", width: "100%" }}>
        
        {/* KES CARD */}
        <motion.div 
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="link-card-form" 
          style={{ 
            background: "#ffffff", 
            border: "1px solid var(--border)",
            borderTop: "3px solid var(--accent-1)",
            padding: "12px 14px", 
            display: "flex", 
            flexDirection: "column", 
            justifyContent: "space-between", 
            minHeight: "105px",
            position: "relative",
            overflow: "hidden",
            borderRadius: "var(--radius-lg)",
            boxShadow: "0 2px 12px rgba(19, 78, 72, 0.03)"
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "10px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--accent-1)" }}>KES Liquid</span>
              <span style={{ fontSize: "9px", color: "var(--accent-1)", background: "var(--accent-wash)", border: "1px solid var(--border)", padding: "1px 4px", borderRadius: "var(--radius-sm)", fontWeight: "700" }}>KES</span>
            </div>
            
            <div style={{ marginTop: "8px" }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
                <AnimatePresence mode="wait">
                  <motion.span 
                    key={isVisible ? "visible" : "hidden"}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12 }}
                    style={{ fontSize: "20px", fontWeight: "800", fontFamily: "var(--font-mono)", color: "var(--text-0)", letterSpacing: "-1px" }}
                  >
                    {isVisible ? balanceKES.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "••••••"}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>
          </div>

          <div style={{ borderTop: "1px solid var(--border)", paddingTop: "8px", marginTop: "8px", display: "flex", flexDirection: "column", gap: "2px", fontSize: "10px" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-2)" }}>Savings:</span>
              <strong style={{ color: "var(--text-0)", fontFamily: "var(--font-mono)" }}>
                {isVisible ? savingsKES.toLocaleString(undefined, { maximumFractionDigits: 0 }) : "•••"}
              </strong>
            </div>
            {overdraftLimit > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--text-2)" }}>Overdraft:</span>
                <strong style={{ color: "var(--red)", fontFamily: "var(--font-mono)" }}>
                  {isVisible ? overdraftLimit.toLocaleString() : "•••"}
                </strong>
              </div>
            )}
          </div>
        </motion.div>

        {/* USD CARD */}
        <motion.div 
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="link-card-form" 
          style={{ 
            background: "#ffffff", 
            border: "1px solid var(--border)",
            borderTop: "3px solid var(--accent-2)",
            padding: "12px 14px", 
            display: "flex", 
            flexDirection: "column", 
            justifyContent: "space-between", 
            minHeight: "105px",
            position: "relative",
            overflow: "hidden",
            borderRadius: "var(--radius-lg)",
            boxShadow: "0 2px 12px rgba(230, 126, 34, 0.03)"
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "10px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--accent-2)" }}>USD Liquid</span>
              <span style={{ fontSize: "9px", color: "var(--accent-2)", background: "#FEF5ED", border: "1px solid var(--border)", padding: "1px 4px", borderRadius: "var(--radius-sm)", fontWeight: "700" }}>USD</span>
            </div>
            
            <div style={{ marginTop: "8px" }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: "4px" }}>
                <AnimatePresence mode="wait">
                  <motion.span 
                    key={isVisible ? "visible" : "hidden"}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12 }}
                    style={{ fontSize: "20px", fontWeight: "800", fontFamily: "var(--font-mono)", color: "var(--text-0)", letterSpacing: "-1px" }}
                  >
                    {isVisible ? balanceUSD.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "••••••"}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>
          </div>

          <div style={{ borderTop: "1px solid var(--border)", paddingTop: "8px", marginTop: "8px", display: "flex", flexDirection: "column", gap: "2px", fontSize: "10px" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-2)" }}>Savings:</span>
              <strong style={{ color: "var(--text-0)", fontFamily: "var(--font-mono)" }}>
                {isVisible ? savingsUSD.toLocaleString(undefined, { maximumFractionDigits: 0 }) : "•••"}
              </strong>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ color: "var(--text-2)" }}>Class:</span>
              <span style={{ fontWeight: 600, color: "var(--accent-2)" }}>Sovereign</span>
            </div>
          </div>
        </motion.div>

      </div>
    </div>
  );
}
