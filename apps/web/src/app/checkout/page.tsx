"use client";

import React, { useState, useEffect } from "react";
import { authClient } from "@/lib/auth-client";
import { AuthScreen } from "@/components/AuthScreen";

interface CheckoutSession {
  id: string;
  amount: number;
  currency: string;
  productName: string;
  productDescription: string;
  status: string;
  successUrl: string;
  cancelUrl: string;
}

interface Merchant {
  companyName: string;
  description: string;
  logoUrl: string | null;
  username: string;
}

export default function CheckoutPage() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sessionData, setSessionData] = useState<CheckoutSession | null>(null);
  const [merchantData, setMerchantData] = useState<Merchant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [customerUser, setCustomerUser] = useState<any | null>(null);
  const [customerBalance, setCustomerBalance] = useState<number>(0);
  
  // Checkout flow state
  const [isProcessing, setIsProcessing] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authLoadingText, setAuthLoadingText] = useState("");

  // Extract session_id from URL
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const id = params.get("session_id");
      if (id) {
        setSessionId(id);
      } else {
        setError("Missing session_id in URL query parameters.");
        setLoading(false);
      }
    }
  }, []);

  // Fetch session details and auth state
  useEffect(() => {
    if (sessionId) {
      fetchSessionDetails();
      checkAuth();
    }
  }, [sessionId]);

  const checkAuth = async () => {
    try {
      const userRes = await fetch("/api/user");
      const userData = await userRes.json();
      if (userData.authenticated && userData.user) {
        setIsAuthenticated(true);
        setCustomerUser(userData.user);
      } else {
        setIsAuthenticated(false);
      }
    } catch (err) {
      console.error("Auth check failed:", err);
      setIsAuthenticated(false);
    }
  };

  const fetchSessionDetails = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/checkout/sessions?session_id=${sessionId}`);
      const data = await res.json();
      
      if (res.ok && data.session) {
        setSessionData(data.session);
        setMerchantData(data.merchant);
      } else {
        setError(data.error || "Failed to load checkout session.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to contact checkout service.");
    } finally {
      setLoading(false);
    }
  };

  // Set the current customer balance based on the checkout currency
  useEffect(() => {
    if (customerUser && sessionData) {
      const isUSD = sessionData.currency === "USD";
      const balance = isUSD ? Number(customerUser.balanceUSD) : Number(customerUser.balance);
      setCustomerBalance(balance);
    }
  }, [customerUser, sessionData]);

  const handlePaymentConfirm = async () => {
    if (!sessionId) return;
    setIsProcessing(true);
    setError(null);

    try {
      const res = await fetch("/api/checkout/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          action: "pay"
        })
      });

      const data = await res.json();
      if (data.redirectUrl) {
        // Redirect to merchant success or failure page
        window.location.href = data.redirectUrl;
      } else {
        setError(data.error || "Payment confirmation failed.");
        setIsProcessing(false);
      }
    } catch (err: any) {
      setError(err.message || "Network error during checkout.");
      setIsProcessing(false);
    }
  };

  const handlePaymentCancel = async () => {
    if (!sessionId) return;
    setIsProcessing(true);
    setError(null);

    try {
      const res = await fetch("/api/checkout/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          action: "cancel"
        })
      });

      const data = await res.json();
      if (data.redirectUrl) {
        window.location.href = data.redirectUrl;
      } else {
        setError("Cancel request failed.");
        setIsProcessing(false);
      }
    } catch (err: any) {
      setError(err.message || "Network error during cancel.");
      setIsProcessing(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "var(--bg-0)", color: "var(--text-1)" }}>
        <div className="spinner" style={{ width: "30px", height: "30px", border: "3px solid var(--border)", borderTop: "3px solid var(--primary)", borderRadius: "50%", animation: "spin 1s linear infinite" }}></div>
        <p style={{ marginTop: "16px", fontSize: "12px", fontFamily: "var(--font-geist-mono)" }}>Securing Connection to Mulla...</p>
      </div>
    );
  }

  if (error && !sessionData) {
    return (
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "var(--bg-0)", color: "var(--text-1)", padding: "24px" }}>
        <div style={{ width: "100%", maxWidth: "400px", border: "1px solid var(--border)", padding: "32px 24px", borderRadius: "1px", textAlign: "center" }}>
          <span style={{ fontSize: "32px" }}>⚠️</span>
          <h2 style={{ fontSize: "16px", fontWeight: "bold", margin: "16px 0 8px" }}>Checkout Error</h2>
          <p style={{ color: "var(--text-2)", fontSize: "12px", marginBottom: "24px" }}>{error}</p>
          <button onClick={() => window.close()} className="action-btn" style={{ width: "100%", height: "40px" }}>Close Window</button>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div style={{ background: "var(--bg-0)" }}>
        <div style={{ position: "absolute", top: "20px", left: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
          <h1 className="logo-text" style={{ fontSize: "20px", margin: 0, letterSpacing: "-1px" }}>Mulla</h1>
          <span style={{ fontSize: "10px", padding: "2px 6px", background: "var(--border)", color: "var(--text-2)", fontFamily: "var(--font-geist-mono)" }}>SECURE CHECKOUT</span>
        </div>
        <AuthScreen
          onAuthSuccess={checkAuth}
          isLoading={authLoading}
          setIsLoading={setAuthLoading}
          loadingText={authLoadingText}
          setLoadingText={setAuthLoadingText}
        />
      </div>
    );
  }

  const amount = sessionData?.amount || 0;
  const currency = sessionData?.currency || "KES";
  const hasSufficientBalance = customerBalance >= amount;

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", padding: "24px", background: "var(--bg-0)", color: "var(--text-1)" }}>
      {/* Absolute Header */}
      <div style={{ position: "absolute", top: "24px", left: "24px", display: "flex", alignItems: "center", gap: "8px" }}>
        <h1 className="logo-text" style={{ fontSize: "22px", margin: 0, letterSpacing: "-1.2px" }}>Mulla</h1>
        <span style={{ fontSize: "9px", padding: "2px 6px", background: "var(--border)", color: "var(--text-2)", fontWeight: "bold", fontFamily: "var(--font-geist-mono)" }}>CHECKOUT</span>
      </div>

      <div style={{ position: "absolute", top: "24px", right: "24px", display: "flex", alignItems: "center", gap: "8px" }}>
        <span style={{ fontSize: "11px", color: "var(--text-2)" }}>Signed in as <strong>@{customerUser?.username}</strong></span>
      </div>

      {/* Checkout Container */}
      <div style={{ display: "flex", flexDirection: "column", width: "100%", maxWidth: "800px", border: "1px solid var(--border)", background: "var(--bg-0)", borderRadius: "1px", overflow: "hidden", marginTop: "40px" }} className="checkout-container">
        
        {/* Left Side: Merchant Info & Product Info */}
        <div style={{ flex: 1, padding: "40px", borderRight: "1px solid var(--border)", background: "var(--bg-1)" }}>
          {/* Merchant Profile */}
          <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "32px" }}>
            <img 
              src={merchantData?.logoUrl || "https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?auto=format&fit=crop&q=80&w=200"} 
              alt={merchantData?.companyName} 
              style={{ width: "56px", height: "56px", borderRadius: "8px", objectFit: "cover", border: "1px solid var(--border)" }}
            />
            <div>
              <h2 style={{ fontSize: "18px", fontWeight: "bold", margin: 0 }}>{merchantData?.companyName}</h2>
              <p style={{ fontSize: "11px", color: "var(--text-2)", margin: "2px 0 0" }}>{merchantData?.description}</p>
            </div>
          </div>

          <hr style={{ border: "none", borderTop: "1px solid var(--border)", margin: "24px 0" }} />

          {/* Product Details */}
          <div>
            <span style={{ fontSize: "10px", color: "var(--text-3)", fontWeight: "bold", letterSpacing: "1px", textTransform: "uppercase" }}>Purchasing</span>
            <h3 style={{ fontSize: "20px", fontWeight: "bold", margin: "8px 0 4px" }}>{sessionData?.productName}</h3>
            {sessionData?.productDescription && (
              <p style={{ fontSize: "12px", color: "var(--text-2)", margin: "0 0 16px" }}>{sessionData?.productDescription}</p>
            )}
            
            <div style={{ marginTop: "32px" }}>
              <span style={{ fontSize: "12px", color: "var(--text-3)" }}>Total Amount</span>
              <div style={{ fontSize: "36px", fontWeight: "900", letterSpacing: "-1.5px", marginTop: "4px" }}>
                {currency} {amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Payment Form / Confirmation */}
        <div style={{ flex: 1, padding: "40px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <h3 style={{ fontSize: "16px", fontWeight: "bold", marginBottom: "24px" }}>Select Payment Balance</h3>
            
            {/* Balance selector card */}
            <div style={{ border: "1px solid var(--border)", padding: "20px", borderRadius: "1px", background: "var(--bg-1)", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <span style={{ fontSize: "10px", color: "var(--text-2)", fontWeight: "bold", fontFamily: "var(--font-geist-mono)" }}>MULLA {currency} ACCOUNT</span>
                <div style={{ fontSize: "18px", fontWeight: "bold", marginTop: "4px" }}>
                  {currency} {customerBalance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--primary)" }}></div>
            </div>

            {/* Error notifications */}
            {error && (
              <div style={{ border: "1px solid var(--accent)", background: "rgba(255,0,0,0.05)", padding: "12px 16px", fontSize: "12px", color: "red", borderRadius: "1px", marginBottom: "20px" }}>
                {error}
              </div>
            )}

            {!hasSufficientBalance && (
              <div style={{ border: "1px solid var(--accent)", background: "rgba(255, 165, 0, 0.05)", padding: "12px 16px", fontSize: "12px", color: "orange", borderRadius: "1px", marginBottom: "20px" }}>
                ⚠️ <strong>Insufficient balance.</strong> You need {currency} {(amount - customerBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })} more to complete this payment.
              </div>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "40px" }}>
            <button
              onClick={handlePaymentConfirm}
              disabled={isProcessing || !hasSufficientBalance}
              className="action-btn"
              style={{
                width: "100%",
                height: "44px",
                background: hasSufficientBalance ? "var(--primary)" : "var(--border)",
                color: hasSufficientBalance ? "var(--bg-0)" : "var(--text-3)",
                fontWeight: "bold",
                fontSize: "13px",
                cursor: hasSufficientBalance && !isProcessing ? "pointer" : "not-allowed",
                border: "none",
                display: "flex",
                justifyItems: "center",
                justifyContent: "center",
                alignItems: "center"
              }}
            >
              {isProcessing ? "Processing Security Clearance..." : `Pay ${currency} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
            </button>

            <button
              onClick={handlePaymentCancel}
              disabled={isProcessing}
              style={{
                width: "100%",
                height: "44px",
                background: "transparent",
                color: "var(--text-2)",
                fontWeight: "semibold",
                fontSize: "12px",
                cursor: !isProcessing ? "pointer" : "not-allowed",
                border: "1px solid var(--border)",
                display: "flex",
                justifyContent: "center",
                alignItems: "center"
              }}
            >
              Cancel and Return
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
