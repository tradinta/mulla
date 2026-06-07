"use client";

import React, { useState, useEffect } from "react";
import { AdminShell } from "@/components/AdminShell";
import { UsersTab, UserRecord } from "@/components/tabs/UsersTab";
import { useRouter } from "next/navigation";

interface RestrictionState {
  send_kes: boolean;
  send_usd: boolean;
  receive_kes: boolean;
  receive_usd: boolean;
  convert_kes: boolean;
  convert_usd: boolean;
  save_kes: boolean;
  save_usd: boolean;
  withdraw_kes: boolean;
  withdraw_usd: boolean;
}

const initialRestrictions: RestrictionState = {
  send_kes: false,
  send_usd: false,
  receive_kes: false,
  receive_usd: false,
  convert_kes: false,
  convert_usd: false,
  save_kes: false,
  save_usd: false,
  withdraw_kes: false,
  withdraw_usd: false,
};

export default function UsersPage() {
  const router = useRouter();

  const [users, setUsers] = useState<UserRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [loading, setLoading] = useState(true);

  // Modals & Action Forms
  const [isCreditOpen, setIsCreditOpen] = useState(false);
  const [creditAmount, setCreditAmount] = useState("");
  const [creditCurrency, setCreditCurrency] = useState<"KES" | "USD">("KES");
  const [creditNote, setCreditNote] = useState("");

  const [isDebitOpen, setIsDebitOpen] = useState(false);
  const [debitAmount, setDebitAmount] = useState("");
  const [debitCurrency, setDebitCurrency] = useState<"KES" | "USD">("KES");
  const [debitNote, setDebitNote] = useState("");

  const [isOverdraftOpen, setIsOverdraftOpen] = useState(false);
  const [overdraftLimit, setOverdraftLimit] = useState("");

  // Granular Restrictions Modal State
  const [isRestrictOpen, setIsRestrictOpen] = useState(false);
  const [restrictions, setRestrictions] = useState<RestrictionState>(initialRestrictions);

  // UI Message State
  const [loadingText, setLoadingText] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users);
      }
    } catch (err) {
      console.error("Failed to load users:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    setActionError("");
    setActionSuccess("");
    const amt = parseFloat(creditAmount);
    if (isNaN(amt) || amt <= 0) {
      setActionError("Amount must be greater than zero");
      return;
    }

    setLoadingText(`Crediting @${selectedUser.username}...`);
    try {
      const res = await fetch("/api/credit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: selectedUser.username,
          amount: amt,
          note: creditNote,
          currency: creditCurrency,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Failed to credit account");
      } else {
        setActionSuccess(`Successfully credited ${amt.toFixed(2)} ${creditCurrency} to @${selectedUser.username}`);
        setCreditAmount("");
        setCreditNote("");
        setIsCreditOpen(false);
        await loadUsers();
        const updated = users.find((u) => u.username === selectedUser.username);
        if (updated) setSelectedUser(updated);
      }
    } catch (err: any) {
      setActionError(err.message || "Network error");
    } finally {
      setLoadingText("");
    }
  };

  const handleDebit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    setActionError("");
    setActionSuccess("");
    const amt = parseFloat(debitAmount);
    if (isNaN(amt) || amt <= 0) {
      setActionError("Amount must be greater than zero");
      return;
    }

    setLoadingText(`Debiting @${selectedUser.username}...`);
    try {
      const res = await fetch("/api/debit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: selectedUser.username,
          amount: amt,
          note: debitNote,
          currency: debitCurrency,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Failed to debit account");
      } else {
        setActionSuccess(`Successfully debited ${amt.toFixed(2)} ${debitCurrency} from @${selectedUser.username}`);
        setDebitAmount("");
        setDebitNote("");
        setIsDebitOpen(false);
        await loadUsers();
        const updated = users.find((u) => u.username === selectedUser.username);
        if (updated) setSelectedUser(updated);
      }
    } catch (err: any) {
      setActionError(err.message || "Network error");
    } finally {
      setLoadingText("");
    }
  };

  const handleOpenRestrict = (user: UserRecord) => {
    setSelectedUser(user);
    const activeList = user.restrictions ? user.restrictions.split(",").map((s) => s.trim().toLowerCase()) : [];
    
    // Reset state based on DB value
    const newState = { ...initialRestrictions };
    Object.keys(newState).forEach((key) => {
      (newState as any)[key] = activeList.includes(key);
    });
    
    setRestrictions(newState);
    setIsRestrictOpen(true);
  };

  const handleSaveRestrictions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    setActionError("");
    setActionSuccess("");
    setLoadingText(`Updating restrictions for @${selectedUser.username}...`);

    // Compile check state back into comma separated string
    const restrictedKeys = Object.keys(restrictions).filter(
      (key) => (restrictions as any)[key] === true
    );
    const restrictionsString = restrictedKeys.join(",");

    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: selectedUser.username, restrictions: restrictionsString }),
      });

      let data: any = {};
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await res.json();
      } else {
        const text = await res.text();
        throw new Error(`Server returned non-JSON response (${res.status}): ${text.substring(0, 120)}`);
      }

      if (!res.ok) {
        setActionError(data.error || "Update restrictions failed");
      } else {
        setActionSuccess(`Successfully updated restrictions for @${selectedUser.username}`);
        setIsRestrictOpen(false);
        await loadUsers();
        // Update selected user locally
        const updated = users.find((u) => u.username === selectedUser.username);
        if (updated) setSelectedUser(updated);
      }
    } catch (err: any) {
      setActionError(err.message || "Network error");
    } finally {
      setLoadingText("");
    }
  };

  const handleSetOverdraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    setActionError("");
    setActionSuccess("");
    const limit = parseFloat(overdraftLimit);
    if (isNaN(limit) || limit < 0) {
      setActionError("Overdraft limit must be a positive number");
      return;
    }

    setLoadingText(`Setting overdraft limit for @${selectedUser.username}...`);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: selectedUser.username, overdraftLimit: limit }),
      });

      let data: any = {};
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await res.json();
      } else {
        const text = await res.text();
        throw new Error(`Server returned non-JSON response (${res.status}): ${text.substring(0, 120)}`);
      }

      if (!res.ok) {
        setActionError(data.error || "Update limit failed");
      } else {
        setActionSuccess(`Overdraft limit updated to KES ${limit.toFixed(2)} for @${selectedUser.username}`);
        setIsOverdraftOpen(false);
        setOverdraftLimit("");
        await loadUsers();
        setSelectedUser({ ...selectedUser, overdraftLimit: limit });
      }
    } catch (err: any) {
      setActionError(err.message || "Network error");
    } finally {
      setLoadingText("");
    }
  };

  return (
    <AdminShell
      activeTab="users"
      title="User Directory"
      selectedUser={selectedUser}
      onRefresh={loadUsers}
      loading={loading || loadingText !== ""}
    >
      {/* Global Alerts */}
      {actionError && (
        <div className="p-4 bg-emergency-red/10 border border-emergency-red/30 text-emergency-red text-sm rounded-xl animate-fade-in flex items-center gap-2">
          <span className="material-symbols-outlined">error</span>
          <span>{actionError}</span>
        </div>
      )}
      {actionSuccess && (
        <div className="p-4 bg-tertiary-fixed-dim/10 border border-tertiary-fixed-dim/30 text-tertiary-fixed-dim text-sm rounded-xl animate-fade-in flex items-center gap-2">
          <span className="material-symbols-outlined">check_circle</span>
          <span>{actionSuccess}</span>
        </div>
      )}

      <UsersTab
        users={users}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        selectedUser={selectedUser}
        onSelectUser={setSelectedUser}
        onCredit={(user) => {
          setSelectedUser(user);
          setIsCreditOpen(true);
        }}
        onDebit={(user) => {
          setSelectedUser(user);
          setIsDebitOpen(true);
        }}
        onLimit={(user) => {
          setSelectedUser(user);
          setIsOverdraftOpen(true);
        }}
        onRestrict={handleOpenRestrict}
        onViewLedger={(user) => {
          router.push(`/${user.username}/audit`);
        }}
      />

      {/* RESTRICTION MODAL */}
      {isRestrictOpen && selectedUser && (
        <div className="fixed inset-0 bg-on-background/50 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-surface-container-lowest border border-outline-variant/30 rounded-2xl p-6 shadow-2xl animate-scale-in max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-outline-variant/30">
              <div>
                <h3 className="text-title-lg font-bold text-emergency-red">Restrict @{selectedUser.username}</h3>
                <p className="text-xs text-outline">Configure granular transaction level restrictions</p>
              </div>
              <button onClick={() => setIsRestrictOpen(false)} className="material-symbols-outlined text-outline hover:text-on-background">close</button>
            </div>

            <form onSubmit={handleSaveRestrictions} className="space-y-5">
              <div className="space-y-4">
                {/* 1. Sending */}
                <div className="p-3 bg-surface-container rounded-xl border border-outline-variant/20">
                  <span className="text-xs text-primary font-bold uppercase tracking-wider block mb-2">Sending Funds (Transfers)</span>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="rounded border-outline-variant text-primary focus:ring-primary h-4.5 w-4.5"
                        checked={restrictions.send_kes}
                        onChange={(e) => setRestrictions({ ...restrictions, send_kes: e.target.checked })}
                      />
                      <span>Block Sending KES</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="rounded border-outline-variant text-primary focus:ring-primary h-4.5 w-4.5"
                        checked={restrictions.send_usd}
                        onChange={(e) => setRestrictions({ ...restrictions, send_usd: e.target.checked })}
                      />
                      <span>Block Sending USD</span>
                    </label>
                  </div>
                </div>

                {/* 2. Receiving */}
                <div className="p-3 bg-surface-container rounded-xl border border-outline-variant/20">
                  <span className="text-xs text-primary font-bold uppercase tracking-wider block mb-2">Receiving Funds (Transfers)</span>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="rounded border-outline-variant text-primary focus:ring-primary h-4.5 w-4.5"
                        checked={restrictions.receive_kes}
                        onChange={(e) => setRestrictions({ ...restrictions, receive_kes: e.target.checked })}
                      />
                      <span>Block Receiving KES</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="rounded border-outline-variant text-primary focus:ring-primary h-4.5 w-4.5"
                        checked={restrictions.receive_usd}
                        onChange={(e) => setRestrictions({ ...restrictions, receive_usd: e.target.checked })}
                      />
                      <span>Block Receiving USD</span>
                    </label>
                  </div>
                </div>

                {/* 3. Converting */}
                <div className="p-3 bg-surface-container rounded-xl border border-outline-variant/20">
                  <span className="text-xs text-primary font-bold uppercase tracking-wider block mb-2">Converting Funds (Currency Swap)</span>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="rounded border-outline-variant text-primary focus:ring-primary h-4.5 w-4.5"
                        checked={restrictions.convert_kes}
                        onChange={(e) => setRestrictions({ ...restrictions, convert_kes: e.target.checked })}
                      />
                      <span>Block Swapping KES</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="rounded border-outline-variant text-primary focus:ring-primary h-4.5 w-4.5"
                        checked={restrictions.convert_usd}
                        onChange={(e) => setRestrictions({ ...restrictions, convert_usd: e.target.checked })}
                      />
                      <span>Block Swapping USD</span>
                    </label>
                  </div>
                </div>

                {/* 4. Saving */}
                <div className="p-3 bg-surface-container rounded-xl border border-outline-variant/20">
                  <span className="text-xs text-primary font-bold uppercase tracking-wider block mb-2">Saving Funds (Savings Wallet Deposit)</span>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="rounded border-outline-variant text-primary focus:ring-primary h-4.5 w-4.5"
                        checked={restrictions.save_kes}
                        onChange={(e) => setRestrictions({ ...restrictions, save_kes: e.target.checked })}
                      />
                      <span>Block Saving KES</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="rounded border-outline-variant text-primary focus:ring-primary h-4.5 w-4.5"
                        checked={restrictions.save_usd}
                        onChange={(e) => setRestrictions({ ...restrictions, save_usd: e.target.checked })}
                      />
                      <span>Block Saving USD</span>
                    </label>
                  </div>
                </div>

                {/* 5. Withdrawing */}
                <div className="p-3 bg-surface-container rounded-xl border border-outline-variant/20">
                  <span className="text-xs text-primary font-bold uppercase tracking-wider block mb-2">Withdrawing from Savings Wallet</span>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="rounded border-outline-variant text-primary focus:ring-primary h-4.5 w-4.5"
                        checked={restrictions.withdraw_kes}
                        onChange={(e) => setRestrictions({ ...restrictions, withdraw_kes: e.target.checked })}
                      />
                      <span>Block Withdrawing KES</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold text-on-surface cursor-pointer select-none">
                      <input
                        type="checkbox"
                        className="rounded border-outline-variant text-primary focus:ring-primary h-4.5 w-4.5"
                        checked={restrictions.withdraw_usd}
                        onChange={(e) => setRestrictions({ ...restrictions, withdraw_usd: e.target.checked })}
                      />
                      <span>Block Withdrawing USD</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant/30">
                <button type="button" onClick={() => setIsRestrictOpen(false)} className="px-4 py-2 bg-surface-container border border-outline-variant rounded-lg text-xs font-semibold hover:bg-surface-container-highest transition-colors">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-emergency-red text-white rounded-lg text-xs font-semibold hover:bg-emergency-red/90 transition-colors">
                  Save Restrictions
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREDIT MODAL */}
      {isCreditOpen && selectedUser && (
        <div className="fixed inset-0 bg-on-background/50 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-6 shadow-xl animate-scale-in">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-outline-variant/30">
              <h3 className="text-title-md font-bold text-secondary-container">Credit @{selectedUser.username}</h3>
              <button onClick={() => setIsCreditOpen(false)} className="material-symbols-outlined text-outline hover:text-on-background">close</button>
            </div>

            <form onSubmit={handleCredit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs text-outline font-semibold uppercase tracking-wider block">Currency</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCreditCurrency("KES")}
                    className={`flex-1 py-2 border rounded-lg text-xs font-semibold transition-colors ${
                      creditCurrency === "KES" ? "bg-primary text-on-primary border-primary" : "bg-surface-container border-outline-variant/50 hover:bg-surface-container-highest"
                    }`}
                  >
                    KES (Shilling)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreditCurrency("USD")}
                    className={`flex-1 py-2 border rounded-lg text-xs font-semibold transition-colors ${
                      creditCurrency === "USD" ? "bg-primary text-on-primary border-primary" : "bg-surface-container border-outline-variant/50 hover:bg-surface-container-highest"
                    }`}
                  >
                    USD (Dollar)
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-outline font-semibold uppercase tracking-wider block">Credit Amount</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  className="w-full bg-surface-container-low border border-outline-variant/50 rounded-lg p-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-on-background"
                  placeholder="0.00"
                  value={creditAmount}
                  onChange={(e) => setCreditAmount(e.target.value)}
                />
                <span className="text-[10px] text-outline block">Funds will be transferred from the Central Reserve to @{selectedUser.username}.</span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-outline font-semibold uppercase tracking-wider block">Memo</label>
                <input
                  type="text"
                  required
                  className="w-full bg-surface-container-low border border-outline-variant/50 rounded-lg p-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-on-background"
                  placeholder="e.g. Event winner payout"
                  value={creditNote}
                  onChange={(e) => setCreditNote(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsCreditOpen(false)} className="px-4 py-2 bg-surface-container border border-outline-variant rounded-lg text-xs font-semibold hover:bg-surface-container-highest transition-colors">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-semibold hover:bg-primary-container transition-colors">
                  Credit Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEBIT MODAL */}
      {isDebitOpen && selectedUser && (
        <div className="fixed inset-0 bg-on-background/50 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-6 shadow-xl animate-scale-in">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-outline-variant/30">
              <h3 className="text-title-md font-bold text-emergency-red">Debit @{selectedUser.username}</h3>
              <button onClick={() => setIsDebitOpen(false)} className="material-symbols-outlined text-outline hover:text-on-background">close</button>
            </div>

            <form onSubmit={handleDebit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs text-outline font-semibold uppercase tracking-wider block">Currency</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDebitCurrency("KES")}
                    className={`flex-1 py-2 border rounded-lg text-xs font-semibold transition-colors ${
                      debitCurrency === "KES" ? "bg-primary text-on-primary border-primary" : "bg-surface-container border-outline-variant/50 hover:bg-surface-container-highest"
                    }`}
                  >
                    KES (Shilling)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDebitCurrency("USD")}
                    className={`flex-1 py-2 border rounded-lg text-xs font-semibold transition-colors ${
                      debitCurrency === "USD" ? "bg-primary text-on-primary border-primary" : "bg-surface-container border-outline-variant/50 hover:bg-surface-container-highest"
                    }`}
                  >
                    USD (Dollar)
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-outline font-semibold uppercase tracking-wider block">Debit Amount</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  className="w-full bg-surface-container-low border border-outline-variant/50 rounded-lg p-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-on-background"
                  placeholder="0.00"
                  value={debitAmount}
                  onChange={(e) => setDebitAmount(e.target.value)}
                />
                <span className="text-[10px] text-outline block">Funds will be deducted from @{selectedUser.username} and returned to the Central Reserve.</span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-outline font-semibold uppercase tracking-wider block">Memo</label>
                <input
                  type="text"
                  required
                  className="w-full bg-surface-container-low border border-outline-variant/50 rounded-lg p-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-on-background"
                  placeholder="e.g. Chargeback correction"
                  value={debitNote}
                  onChange={(e) => setDebitNote(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsDebitOpen(false)} className="px-4 py-2 bg-surface-container border border-outline-variant rounded-lg text-xs font-semibold hover:bg-surface-container-highest transition-colors">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-emergency-red text-white rounded-lg text-xs font-semibold hover:bg-emergency-red/90 transition-colors">
                  Debit Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OVERDRAFT MODAL */}
      {isOverdraftOpen && selectedUser && (
        <div className="fixed inset-0 bg-on-background/50 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-6 shadow-xl animate-scale-in">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-outline-variant/30">
              <h3 className="text-title-md font-bold text-on-background">Modify Overdraft Limit</h3>
              <button onClick={() => setIsOverdraftOpen(false)} className="material-symbols-outlined text-outline hover:text-on-background">close</button>
            </div>

            <form onSubmit={handleSetOverdraft} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs text-outline font-semibold uppercase tracking-wider block">Overdraft Limit (KES)</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  className="w-full bg-surface-container-low border border-outline-variant/50 rounded-lg p-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-on-background"
                  placeholder="0.00"
                  value={overdraftLimit}
                  onChange={(e) => setOverdraftLimit(e.target.value)}
                />
                <span className="text-[10px] text-outline block">Allows user balance to go negative down to this limit. Set to 0 to disable.</span>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsOverdraftOpen(false)} className="px-4 py-2 bg-surface-container border border-outline-variant rounded-lg text-xs font-semibold hover:bg-surface-container-highest transition-colors">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-semibold hover:bg-primary-container transition-colors">
                  Update Limit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
