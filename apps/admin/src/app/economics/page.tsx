"use client";

import React, { useState, useEffect } from "react";
import { AdminShell } from "@/components/AdminShell";
import { EconomicsTab } from "@/components/tabs/EconomicsTab";

interface AdminStats {
  totalCirculatingKES: number;
  centralReserveBalanceKES: number;
  totalMintedKES: number;
  totalFeesKES: number;
  totalCirculatingUSD: number;
  centralReserveBalanceUSD: number;
  totalMintedUSD: number;
  totalFeesUSD: number;
  totalUsers: number;
  totalTransactions: number;
}

export default function EconomicsPage() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  const loadEconomics = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/stats");
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
      }
    } catch (err) {
      console.error("Failed to load economics stats:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEconomics();
  }, []);

  return (
    <AdminShell
      activeTab="economics"
      title="Sovereign Console"
      onRefresh={loadEconomics}
      loading={loading}
    >
      <EconomicsTab stats={stats} />
    </AdminShell>
  );
}
