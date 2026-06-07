"use client";

import React, { useState, useEffect, use } from "react";
import { AdminShell } from "@/components/AdminShell";
import { LedgerTab } from "@/components/tabs/LedgerTab";
import { UserRecord } from "@/components/tabs/UsersTab";
import { useRouter } from "next/navigation";

interface AuditPageProps {
  params: Promise<{ username: string }>;
}

export default function UserAuditPage({ params }: AuditPageProps) {
  const router = useRouter();
  const { username } = use(params);

  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [userHistory, setUserHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Fetch users list to find selectedUser metadata
      const usersRes = await fetch("/api/users");
      if (!usersRes.ok) {
        throw new Error("Failed to fetch user directory");
      }
      const usersData = await usersRes.json();
      const matched = usersData.users.find(
        (u: UserRecord) => u.username.toLowerCase() === username.toLowerCase()
      );
      
      if (!matched) {
        setError(`User @${username} not found in database`);
        setSelectedUser(null);
        return;
      }
      
      setSelectedUser(matched);

      // Fetch transaction history
      const historyRes = await fetch(`/api/history?username=${matched.username}`);
      if (!historyRes.ok) {
        throw new Error("Failed to load user transaction history");
      }
      const historyData = await historyRes.json();
      setUserHistory(historyData.transactions);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to load audit trail data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [username]);

  return (
    <AdminShell
      activeTab="ledger"
      title={`Audit Trail: @${username}`}
      selectedUser={selectedUser}
      onRefresh={loadData}
      loading={loading}
    >
      {error && (
        <div className="p-4 bg-emergency-red/10 border border-emergency-red/30 text-emergency-red text-sm rounded-xl animate-fade-in flex items-center gap-2">
          <span className="material-symbols-outlined">error</span>
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && selectedUser && (
        <LedgerTab
          selectedUser={selectedUser}
          userHistory={userHistory}
          onRefresh={loadData}
          onBackToUsers={() => router.push("/?tab=users")}
        />
      )}
    </AdminShell>
  );
}
