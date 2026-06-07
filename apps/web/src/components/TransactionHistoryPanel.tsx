"use client";

import React, { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer
} from "recharts";
import { TransactionList } from "./TransactionList";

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

interface TransactionHistoryPanelProps {
  transactions: Transaction[];
  currentUsername: string;
  onSelectTransaction: (tx: Transaction) => void;
  onExploreTxid: (txid: string) => void;
}

export function TransactionHistoryPanel({
  transactions,
  currentUsername,
  onSelectTransaction,
  onExploreTxid
}: TransactionHistoryPanelProps) {
  
  // 1. Group daily transacted volume for the Scrollable Line/Area Chart
  const dailyChartData = useMemo(() => {
    const dailyMap: Record<string, { date: string; volume: number }> = {};
    
    // Sort transactions chronologically for chronological chart timeline
    const sortedTxs = [...transactions].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );

    sortedTxs.forEach((tx) => {
      if (tx.status !== "SUCCESS") return;
      const dateStr = new Date(tx.createdAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric"
      });
      if (!dailyMap[dateStr]) {
        dailyMap[dateStr] = { date: dateStr, volume: 0 };
      }
      dailyMap[dateStr].volume += tx.amount;
    });

    const list = Object.values(dailyMap);
    // If empty, return a couple of default points to keep the chart beautiful
    if (list.length === 0) {
      return [
        { date: "Initial", volume: 0 },
        { date: "Active Node", volume: 0 }
      ];
    }
    return list;
  }, [transactions]);

  // 2. Count Inbound vs Outbound for the Donut Chart
  const donutData = useMemo(() => {
    let inboundTotal = 0;
    let outboundTotal = 0;

    transactions.forEach((tx) => {
      if (tx.status !== "SUCCESS") return;
      
      const isSender = tx.senderUsername === currentUsername;
      const isMint = tx.type === "MINT";
      const isCredit = tx.type === "CREDIT";
      const isDebit = tx.type === "DEBIT";

      // Classify Inbound vs Outbound
      if (isMint || isCredit) {
        inboundTotal += tx.amount;
      } else if (isDebit) {
        outboundTotal += tx.amount;
      } else if (tx.type.includes("SAVINGS")) {
        if (tx.type === "SAVINGS_DEPOSIT") {
          outboundTotal += tx.amount;
        } else {
          inboundTotal += tx.amount;
        }
      } else if (tx.type === "CASH_OUT") {
        outboundTotal += tx.amount;
      } else if (tx.type === "TRANSFER") {
        if (isSender) {
          outboundTotal += tx.amount;
        } else {
          inboundTotal += tx.amount;
        }
      }
    });

    return [
      { name: "Inbound", value: inboundTotal },
      { name: "Outbound", value: outboundTotal }
    ];
  }, [transactions, currentUsername]);

  const totalFlow = donutData[0].value + donutData[1].value;
  const inboundPct = totalFlow > 0 ? Math.round((donutData[0].value / totalFlow) * 100) : 0;
  const outboundPct = totalFlow > 0 ? Math.round((donutData[1].value / totalFlow) * 100) : 0;

  // Determine width of timeline scroll box based on number of days (at least 500px to enable scrolling)
  const chartWidth = Math.max(500, dailyChartData.length * 60);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", width: "100%" }}>
      
      {/* Charts Section */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "16px" }}>
        
        {/* Scrollable Usage Chart */}
        <div className="link-card-form" style={{ padding: "16px", background: "#ffffff", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)" }}>
          <div style={{ marginBottom: "12px" }}>
            <span style={{ fontSize: "11px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", color: "var(--text-1)" }}>
              Transacted Volume Trend
            </span>
            <span style={{ fontSize: "10px", color: "var(--text-2)", display: "block", marginTop: "2px" }}>
              Scroll horizontally to navigate timeline history
            </span>
          </div>

          <div style={{ width: "100%", overflowX: "auto", paddingBottom: "8px" }}>
            <div style={{ width: `${chartWidth}px`, height: "180px" }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--accent-1)" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="var(--accent-1)" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis 
                    dataKey="date" 
                    tickLine={false} 
                    axisLine={false}
                    tick={{ fontSize: 10, fill: "var(--text-2)", fontFamily: "var(--font-mono)" }}
                  />
                  <YAxis 
                    tickLine={false} 
                    axisLine={false}
                    tick={{ fontSize: 10, fill: "var(--text-2)", fontFamily: "var(--font-mono)" }}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "#ffffff",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius)",
                      fontSize: "11px",
                      fontFamily: "var(--font-sans)",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.04)"
                    }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="volume" 
                    stroke="var(--accent-1)" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#colorVolume)" 
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Donut Chart: Inbound vs Outbound */}
        <div className="link-card-form" style={{ padding: "16px", background: "#ffffff", border: "1px solid var(--border)", borderRadius: "var(--radius-lg)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px" }}>
          <div>
            <span style={{ fontSize: "11px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", color: "var(--text-1)", display: "block" }}>
              Ledger Flow Type
            </span>
            <span style={{ fontSize: "9px", color: "var(--text-2)", textTransform: "uppercase", display: "block", marginTop: "2px" }}>
              Inbound vs Outbound Proportion
            </span>
            
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "11px" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--green)" }} />
                <span style={{ color: "var(--text-1)" }}>Inbound:</span>
                <strong style={{ fontFamily: "var(--font-mono)", color: "var(--text-0)" }}>
                  {donutData[0].value.toFixed(2)} ({inboundPct}%)
                </strong>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "11px" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--accent-1)" }} />
                <span style={{ color: "var(--text-1)" }}>Outbound:</span>
                <strong style={{ fontFamily: "var(--font-mono)", color: "var(--text-0)" }}>
                  {donutData[1].value.toFixed(2)} ({outboundPct}%)
                </strong>
              </div>
            </div>
          </div>

          <div style={{ width: "100px", height: "100px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  cx="50%"
                  cy="50%"
                  innerRadius={28}
                  outerRadius={42}
                  paddingAngle={4}
                  dataKey="value"
                >
                  <Cell fill="var(--green)" />
                  <Cell fill="var(--accent-1)" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Full Transaction list with Filters and Search below */}
      <TransactionList
        transactions={transactions}
        currentUsername={currentUsername}
        onSelectTransaction={onSelectTransaction}
        onExploreTxid={onExploreTxid}
        minimal={false}
      />
    </div>
  );
}
