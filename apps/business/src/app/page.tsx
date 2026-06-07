"use client";

import React, { useState, useEffect } from "react";
import { Sidebar, MenuItem } from "@/components/Sidebar";
import { OverviewTab } from "@/components/tabs/OverviewTab";
import { KeysTab } from "@/components/tabs/KeysTab";
import { SandboxTab } from "@/components/tabs/SandboxTab";
import { LoginScreen } from "@/components/LoginScreen";
import { io } from "socket.io-client";

interface MerchantTransaction {
  id: string;
  customerEmail: string;
  amount: number;
  fee: number;
  currency: string;
  date: string;
  status: "succeeded" | "failed" | "pending";
  type: string;
  refNumber: string | null;
}

export default function BusinessApp() {
  const [businessUser, setBusinessUser] = useState<any | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [activeTab, setActiveTab] = useState<"overview" | "keys" | "sandbox">("overview");
  const [showKeys, setShowKeys] = useState(false);
  const [pubKey, setPubKey] = useState("");
  const [secKey, setSecKey] = useState("");
  const [tillNumber, setTillNumber] = useState("");
  
  // Real database balances
  const [balanceKES, setBalanceKES] = useState<number>(0);
  const [balanceUSD, setBalanceUSD] = useState<number>(0);

  // Checkout Sandbox states
  const [email, setEmail] = useState("john.doe@gmail.com");
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  
  // Checkout success notification
  const [successSessionId, setSuccessSessionId] = useState<string | null>(null);

  const [transactions, setTransactions] = useState<MerchantTransaction[]>([]);

  // Check URL search parameters for checkout completion redirect
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const success = params.get("checkout_success");
      const sessionId = params.get("session_id");
      if (success === "true" && sessionId) {
        setSuccessSessionId(sessionId);
        
        // Clean up URL parameters
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    }
  }, []);

  // Fetch initial session
  useEffect(() => {
    checkSession();
  }, []);

  useEffect(() => {
    if (!businessUser) return;

    const socket = io("http://localhost:3005", {
      withCredentials: true,
      transports: ["websocket", "polling"]
    });

    socket.on("connect", () => {
      console.log("Business WebSocket connected:", socket.id);
      socket.emit("subscribe_merchant", { merchantId: businessUser.id });
    });

    socket.on("checkout_success", (data: any) => {
      console.log("Real-time checkout success received:", data);
      checkSession();
    });

    socket.on("user_alert", (data: any) => {
      console.log("Business user alert received:", data);
      checkSession();
    });

    return () => {
      socket.disconnect();
    };
  }, [businessUser?.id]);

  const checkSession = async () => {
    try {
      const res = await fetch("/api/session");
      const data = await res.json();
      if (data.authenticated) {
        setBusinessUser(data.user);
        if (data.business) {
          setPubKey(data.business.pubKey);
          setSecKey(data.business.secKey);
          setTillNumber(data.business.tillNumber || "");
          setBalanceKES(data.business.balanceKES || 0);
          setBalanceUSD(data.business.balanceUSD || 0);
        }
        if (data.transactions) {
          setTransactions(data.transactions);
        }
      } else {
        setBusinessUser(null);
      }
    } catch (err) {
      console.error("Session check error:", err);
    } finally {
      setAuthChecking(false);
    }
  };

  const handleLogout = async () => {
    setCheckoutLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setBusinessUser(null);
    } catch (err) {
      console.error("Failed to logout:", err);
    } finally {
      setCheckoutLoading(false);
    }
  };

  const regenerateKeys = async () => {
    if (confirm("Are you sure you want to roll your API keys? Your existing keys will be deactivated immediately.")) {
      try {
        const res = await fetch("/api/credentials/regenerate", { method: "POST" });
        const data = await res.json();
        if (data.success) {
          setPubKey(data.pubKey);
          setSecKey(data.secKey);
          alert("API keys rolled successfully!");
        } else {
          alert("Failed to roll API keys: " + (data.error || "Unknown error"));
        }
      } catch (err: any) {
        alert("Error rolling keys: " + err.message);
      }
    }
  };

  // Launch Checkout Flow
  const handleCheckoutDemo = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutLoading(true);

    try {
      const response = await fetch("http://localhost:3000/api/checkout/sessions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${secKey}`
        },
        body: JSON.stringify({
          amount: 149.00,
          currency: "USD",
          customer_email: email,
          product_name: "Elite Wireless Mechanical Keyboard",
          success_url: "http://localhost:3001/?checkout_success=true",
          cancel_url: "http://localhost:3001/?checkout_cancel=true"
        })
      });

      const data = await response.json();
      if (data && data.url) {
        window.location.href = data.url;
      } else {
        alert("Failed to create checkout session: " + (data.error || "Unknown error"));
        setCheckoutLoading(false);
      }
    } catch (err: any) {
      console.error(err);
      alert("Error contacting payment API: " + err.message);
      setCheckoutLoading(false);
    }
  };

  if (authChecking) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
          <span className="text-sm text-outline font-semibold">Checking authorization...</span>
        </div>
      </div>
    );
  }

  if (!businessUser) {
    return (
      <LoginScreen
        appName="Business Suite"
        onLoginSuccess={checkSession}
      />
    );
  }

  const sidebarMenuItems: MenuItem[] = [
    { label: "Overview", icon: "dashboard", value: "overview" },
    { label: "API Credentials", icon: "key", value: "keys" },
    { label: "Sandbox Store", icon: "shopping_cart", value: "sandbox" },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background font-manrope text-on-background">
      {/* Reusable Sidebar */}
      <Sidebar
        brandText="Mulla Business"
        menuItems={sidebarMenuItems}
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab)}
        user={{
          name: businessUser.name,
          username: businessUser.username,
          email: businessUser.email,
          role: "Merchant Partner",
          image: businessUser.image,
        }}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-background relative h-full">
        {/* Top App Bar */}
        <header className="h-20 bg-surface border-b border-outline-variant/30 flex justify-between items-center px-container-margin shrink-0 relative z-20">
          <div className="flex items-center gap-4">
            <span className="text-headline-lg-mobile md:text-headline-lg font-bold text-primary tracking-tight">
              {activeTab === "overview" && "Business Overview"}
              {activeTab === "keys" && "Developer Credentials"}
              {activeTab === "sandbox" && "E-Commerce Sandbox"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs px-3 py-1.5 rounded-full bg-teal-muted text-primary font-bold">
              Test Mode
            </span>
          </div>
        </header>

        {/* Scrollable Content Container */}
        <div className="flex-1 overflow-y-auto p-container-margin">
          <div className="max-w-[1140px] mx-auto space-y-6 pb-24 md:pb-8">
            
            {/* Success Alert Banner if Sandbox payment returns */}
            {successSessionId && (
              <div className="bg-tertiary-fixed-dim/10 border border-tertiary-fixed-dim/30 rounded-xl p-card-padding flex items-center justify-between gap-4 shadow-sm animate-slide-up">
                <div>
                  <span className="text-tertiary-fixed-dim font-bold mr-2">Payment Successful!</span>
                  <span className="text-sm text-on-background">
                    Sandbox checkout session completed for <strong>$149.00</strong> (ID: {successSessionId})
                  </span>
                </div>
                <button onClick={() => setSuccessSessionId(null)} className="text-outline hover:text-on-background text-lg font-bold">&times;</button>
              </div>
            )}

            {/* Tab rendering */}
            {activeTab === "overview" && (
              <OverviewTab 
                transactions={transactions} 
                balanceKES={balanceKES}
                balanceUSD={balanceUSD}
                tillNumber={tillNumber}
              />
            )}

            {activeTab === "keys" && (
              <KeysTab
                pubKey={pubKey}
                secKey={secKey}
                showKeys={showKeys}
                setShowKeys={setShowKeys}
                onRegenerateKeys={regenerateKeys}
              />
            )}

            {activeTab === "sandbox" && (
              <SandboxTab
                email={email}
                setEmail={setEmail}
                checkoutLoading={checkoutLoading}
                handleCheckoutDemo={handleCheckoutDemo}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
