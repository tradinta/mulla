import React from "react";

export interface UserRecord {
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
  restrictions: string;
  overdraftLimit: number;
  image?: string;
}

interface UsersTabProps {
  users: UserRecord[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  selectedUser: UserRecord | null;
  onSelectUser: (user: UserRecord) => void;
  onCredit: (user: UserRecord) => void;
  onDebit: (user: UserRecord) => void;
  onLimit: (user: UserRecord) => void;
  onRestrict: (user: UserRecord) => void;
  onViewLedger: (user: UserRecord) => void;
}

export function UsersTab({
  users,
  searchTerm,
  setSearchTerm,
  selectedUser,
  onSelectUser,
  onCredit,
  onDebit,
  onLimit,
  onRestrict,
  onViewLedger,
}: UsersTabProps) {
  const filteredUsers = users.filter(
    (u) =>
      u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Search Input */}
      <div className="relative flex items-center bg-surface-container-low border border-outline-variant rounded-full px-4 py-2.5 w-full focus-within:border-primary focus-within:ring-1 focus-within:ring-primary transition-all">
        <span className="material-symbols-outlined text-outline mr-2 text-[20px]">search</span>
        <input
          type="text"
          placeholder="Search username, real name or email address..."
          className="bg-transparent border-none focus:outline-none focus:ring-0 text-body-md text-on-surface w-full placeholder:text-outline"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Users Table */}
      <div className="bg-surface-container-lowest border border-surface-container rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-outline-variant text-outline font-semibold">
                <th className="p-4">Username</th>
                <th className="p-4">Full Name</th>
                <th className="p-4">KES Balance (Savings)</th>
                <th className="p-4">USD Balance (Savings)</th>
                <th className="p-4">Overdraft (KES)</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user) => {
                  const activeRestrictions = user.restrictions
                    ? user.restrictions.split(",").filter(Boolean)
                    : [];
                  const isRestricted = activeRestrictions.length > 0;

                  return (
                    <tr
                      key={user.id}
                      onClick={() => onSelectUser(user)}
                      className={`border-b border-outline-variant/30 cursor-pointer transition-colors hover:bg-surface-container-low/50 ${
                        selectedUser?.id === user.id ? "bg-surface-container-low" : ""
                      }`}
                    >
                      <td className="p-4 font-semibold text-primary">@{user.username}</td>
                      <td className="p-4 text-on-background">{user.name}</td>
                      <td className="p-4 font-mono">
                        {user.balance.toFixed(2)} <span className="text-outline text-xs">({user.savings.toFixed(2)})</span>
                      </td>
                      <td className="p-4 font-mono text-primary-tint">
                        ${user.balanceUSD.toFixed(2)} <span className="text-outline text-xs">(${user.savingsUSD.toFixed(2)})</span>
                      </td>
                      <td className="p-4 font-mono text-on-surface-variant">
                        {user.overdraftLimit > 0 ? `${user.overdraftLimit.toFixed(2)}` : "None"}
                      </td>
                      <td className="p-4">
                        {isRestricted ? (
                          <span
                            title={activeRestrictions.join(", ")}
                            className="text-[10px] text-emergency-red bg-emergency-red/10 px-2 py-0.5 rounded font-bold uppercase cursor-help"
                          >
                            Restricted ({activeRestrictions.length})
                          </span>
                        ) : (
                          <span className="text-[10px] text-tertiary-fixed-dim bg-tertiary-fixed-dim/10 px-2 py-0.5 rounded font-bold uppercase">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => onCredit(user)}
                            className="px-2.5 py-1 bg-primary text-on-primary rounded text-xs font-semibold hover:bg-primary-container transition-colors"
                          >
                            Credit
                          </button>
                          <button
                            onClick={() => onDebit(user)}
                            className="px-2.5 py-1 bg-surface-container border border-outline-variant rounded text-xs font-semibold hover:bg-surface-container-highest transition-colors"
                          >
                            Debit
                          </button>
                          <button
                            onClick={() => onLimit(user)}
                            className="px-2.5 py-1 bg-surface-container border border-outline-variant rounded text-xs font-semibold text-on-surface-variant hover:bg-surface-container-highest transition-colors"
                          >
                            Limit
                          </button>
                          <button
                            onClick={() => onRestrict(user)}
                            className="px-2.5 py-1 bg-surface-container border border-emergency-red/25 text-emergency-red rounded text-xs font-semibold hover:bg-emergency-red/10 transition-colors"
                          >
                            Restrict
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-outline">
                    No users found matching query
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Selected User Quickview */}
      {selectedUser && (
        <div className="bg-surface-container rounded-xl p-4 border border-outline-variant/30 flex items-center justify-between gap-4 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-surface-tint overflow-hidden flex-shrink-0 flex items-center justify-center text-white font-bold text-sm">
              {selectedUser.image ? (
                <img src={selectedUser.image} alt={selectedUser.name} className="w-full h-full object-cover" />
              ) : (
                selectedUser.name.charAt(0).toUpperCase()
              )}
            </div>
            <div>
              <h4 className="text-body-md font-semibold text-on-surface">{selectedUser.name}</h4>
              <p className="text-xs text-outline">@{selectedUser.username} &bull; {selectedUser.email}</p>
            </div>
          </div>

          <button
            onClick={() => onViewLedger(selectedUser)}
            className="px-4 py-1.5 bg-primary text-on-primary rounded-lg text-xs font-semibold hover:bg-primary-container transition-colors flex items-center gap-1"
          >
            <span>View User Audit Trail</span>
            <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
          </button>
        </div>
      )}
    </div>
  );
}
