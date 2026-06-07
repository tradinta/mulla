"use client";

import React, { useState, useEffect } from "react";
import { Sidebar, MenuItem } from "@/components/Sidebar";
import { LoginScreen } from "@/components/LoginScreen";
import { io } from "socket.io-client";
import { useRouter } from "next/navigation";

interface AdminShellProps {
  children: React.ReactNode;
  activeTab: "economics" | "users" | "ledger" | "none";
  title: string;
  selectedUser?: { username: string } | null;
  onRefresh?: () => void;
  loading?: boolean;
}

export function AdminShell({
  children,
  activeTab,
  title,
  selectedUser,
  onRefresh,
  loading = false,
}: AdminShellProps) {
  const router = useRouter();
  const [adminUser, setAdminUser] = useState<any | null>(null);
  const [authReason, setAuthReason] = useState<string>("NO_TOKEN");
  const [authChecking, setAuthChecking] = useState(true);

  // Mint modal state
  const [isMintOpen, setIsMintOpen] = useState(false);
  const [mintAmount, setMintAmount] = useState("");
  const [mintCurrency, setMintCurrency] = useState<"KES" | "USD">("KES");
  const [mintNote, setMintNote] = useState("");

  const [loadingText, setLoadingText] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  useEffect(() => {
    checkSession();
  }, []);

  useEffect(() => {
    if (!adminUser) return;

    const socket = io("http://localhost:3005", {
      withCredentials: true,
      transports: ["websocket", "polling"],
    });

    socket.on("connect", () => {
      console.log("Admin WebSocket connected inside shell:", socket.id);
    });

    socket.on("admin_ledger_update", (data) => {
      console.log("Admin real-time update received in shell:", data);
      if (onRefresh) {
        onRefresh();
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [adminUser?.id, onRefresh]);

  const checkSession = async () => {
    try {
      const res = await fetch("/api/session");
      const data = await res.json();
      if (data.authenticated) {
        setAdminUser(data.user);
        setAuthReason("AUTHORIZED");
      } else {
        setAdminUser(data.user || null);
        setAuthReason(data.reason || "NO_TOKEN");
      }
    } catch (err) {
      console.error("Session check failed inside shell:", err);
      setAdminUser(null);
      setAuthReason("CONNECTION_ERROR");
    } finally {
      setAuthChecking(false);
    }
  };

  const handleLogout = async () => {
    setLoadingText("Logging out...");
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setAdminUser(null);
      setAuthReason("NO_TOKEN");
      router.push("/");
    } catch (err) {
      console.error("Failed to logout:", err);
    } finally {
      setLoadingText("");
    }
  };

  const handleMint = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError("");
    setActionSuccess("");
    const amt = parseFloat(mintAmount);
    if (isNaN(amt) || amt <= 0) {
      setActionError("Amount must be greater than zero");
      return;
    }

    setLoadingText("Minting Coins...");
    try {
      const res = await fetch("/api/mint", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amt, note: mintNote, currency: mintCurrency }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error || "Minting failed");
      } else {
        setActionSuccess(`Successfully minted ${amt.toFixed(2)} ${mintCurrency} to Central Reserve`);
        setMintAmount("");
        setMintNote("");
        setIsMintOpen(false);
        if (onRefresh) {
          onRefresh();
        }
      }
    } catch (err: any) {
      setActionError(err.message || "Network error");
    } finally {
      setLoadingText("");
    }
  };

  if (authChecking) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background font-manrope">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
          <span className="text-sm text-outline font-semibold">Checking authorization...</span>
        </div>
      </div>
    );
  }

  if (authReason !== "AUTHORIZED" || !adminUser) {
    if (authReason === "FORBIDDEN_ROLE") {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background px-6 font-manrope">
          <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-8 shadow-[0_16px_40px_rgba(49,103,97,0.06)] space-y-6 text-center">
            <h1 className="text-2xl font-bold text-emergency-red">Access Forbidden</h1>
            <p className="text-body-md text-text-secondary leading-relaxed">
              Your account (@{adminUser?.username || adminUser?.email}) does not have permission to access the Sovereign Admin Console. 
              Please sign in with an administrator account.
            </p>
            <button
              onClick={handleLogout}
              className="w-full bg-primary hover:bg-primary-container text-on-primary font-bold py-3.5 rounded-lg text-sm transition-all shadow-md"
            >
              Sign Out
            </button>
          </div>
        </div>
      );
    }

    return (
      <LoginScreen
        appName="Sovereign Admin Console"
        onLoginSuccess={checkSession}
      />
    );
  }

  const sidebarMenuItems: MenuItem[] = [
    { label: "Reserve Metrics", icon: "dashboard", value: "economics" },
    { label: "User Registry", icon: "groups", value: "users" },
  ];

  if (selectedUser) {
    sidebarMenuItems.push({
      label: `Audit Trail (@${selectedUser.username})`,
      icon: "history",
      value: "ledger",
    });
  }

  const handleSidebarTabChange = (tabValue: string) => {
    if (tabValue === "economics") {
      router.push("/economics");
    } else if (tabValue === "users") {
      router.push("/users");
    } else if (tabValue === "ledger" && selectedUser) {
      router.push(`/${selectedUser.username}/audit`);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background font-manrope text-on-background">
      {/* Loading Overlay */}
      {(loadingText || loading) && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-[9999] flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
            <span className="text-sm font-semibold text-primary">{loadingText || "Executing sovereign action..."}</span>
          </div>
        </div>
      )}

      {/* Reusable Sidebar */}
      <Sidebar
        brandText="Mulla Sovereign Admin"
        menuItems={sidebarMenuItems}
        activeTab={activeTab}
        onTabChange={handleSidebarTabChange}
        user={{
          name: adminUser.name,
          username: adminUser.username,
          email: adminUser.email,
          role: "Administrator",
          image: adminUser.image,
        }}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-background relative h-full">
        {/* Top App Bar */}
        <header className="h-20 bg-surface border-b border-outline-variant/30 flex justify-between items-center px-container-margin shrink-0 relative z-20">
          <div className="flex items-center gap-4">
            <span className="text-headline-lg-mobile md:text-headline-lg font-bold text-primary tracking-tight">
              {title}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onRefresh && (
              <button
                onClick={onRefresh}
                className="px-4 py-2 bg-surface-container border border-outline-variant rounded-lg text-xs font-semibold hover:bg-surface-container-highest transition-colors flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[16px]">sync</span>
                <span>Sync</span>
              </button>
            )}
            <button
              onClick={() => setIsMintOpen(true)}
              className="px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-semibold hover:bg-primary-container transition-colors flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">add_card</span>
              <span>Mint Currency</span>
            </button>
          </div>
        </header>

        {/* Scrollable Content Container */}
        <div className="flex-1 overflow-y-auto p-container-margin">
          <div className="max-w-[1140px] mx-auto space-y-6 pb-24 md:pb-8">
            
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

            {children}
          </div>
        </div>
      </main>

      {/* Mint Modal */}
      {isMintOpen && (
        <div className="fixed inset-0 bg-on-background/50 backdrop-blur-sm z-[999] flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-6 shadow-xl animate-scale-in">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-outline-variant/30">
              <h3 className="text-title-md font-bold text-primary">Mint Sovereign Coins</h3>
              <button onClick={() => setIsMintOpen(false)} className="material-symbols-outlined text-outline hover:text-on-background">close</button>
            </div>

            <form onSubmit={handleMint} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs text-outline font-semibold uppercase tracking-wider block">Currency</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setMintCurrency("KES")}
                    className={`flex-1 py-2 border rounded-lg text-xs font-semibold transition-colors ${
                      mintCurrency === "KES" ? "bg-primary text-on-primary border-primary" : "bg-surface-container border-outline-variant/50 hover:bg-surface-container-highest"
                    }`}
                  >
                    KES (Shilling)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMintCurrency("USD")}
                    className={`flex-1 py-2 border rounded-lg text-xs font-semibold transition-colors ${
                      mintCurrency === "USD" ? "bg-primary text-on-primary border-primary" : "bg-surface-container border-outline-variant/50 hover:bg-surface-container-highest"
                    }`}
                  >
                    USD (Dollar)
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-outline font-semibold uppercase tracking-wider block">Mint Amount</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  className="w-full bg-surface-container-low border border-outline-variant/50 rounded-lg p-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-on-background"
                  placeholder="0.00"
                  value={mintAmount}
                  onChange={(e) => setMintAmount(e.target.value)}
                />
                <span className="text-[10px] text-outline block">Minted coins accrue exclusively to the Central Reserve balance.</span>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-outline font-semibold uppercase tracking-wider block">Memo</label>
                <input
                  type="text"
                  required
                  className="w-full bg-surface-container-low border border-outline-variant/50 rounded-lg p-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary text-on-background"
                  placeholder="e.g. Reserve allocation"
                  value={mintNote}
                  onChange={(e) => setMintNote(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsMintOpen(false)} className="px-4 py-2 bg-surface-container border border-outline-variant rounded-lg text-xs font-semibold hover:bg-surface-container-highest transition-colors">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-semibold hover:bg-primary-container transition-colors">
                  Mint Coins
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
