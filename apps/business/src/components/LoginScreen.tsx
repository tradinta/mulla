import React, { useState } from "react";

interface LoginScreenProps {
  appName: string;
  onLoginSuccess: () => void;
}

export function LoginScreen({ appName, onLoginSuccess }: LoginScreenProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || data.message || "Invalid credentials");
      } else {
        onLoginSuccess();
      }
    } catch (err: any) {
      setError(err.message || "An error occurred during sign in");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-container-margin py-section-gap font-manrope">
      <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-8 shadow-[0_16px_40px_rgba(49,103,97,0.06)] relative overflow-hidden">
        
        {/* Soft background accents */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-teal-muted rounded-full filter blur-3xl opacity-60 -mr-16 -mt-16"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-secondary-fixed/30 rounded-full filter blur-3xl opacity-60 -ml-16 -mb-16"></div>

        <div className="relative z-10 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-display-lg font-bold text-primary tracking-tight leading-none">Mulla</h1>
            <p className="text-body-md text-text-secondary uppercase tracking-widest text-xs font-bold">{appName}</p>
          </div>

          {error && (
            <div className="p-3.5 bg-emergency-red/5 border border-emergency-red/20 text-emergency-red text-xs rounded-lg animate-fade-in font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs text-outline font-semibold uppercase tracking-wider block">Email Address</label>
              <input
                type="email"
                required
                placeholder="you@mulla.co"
                className="w-full bg-surface-container-low border border-outline-variant/50 rounded-lg p-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all text-on-background placeholder:text-outline-variant/60"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-outline font-semibold uppercase tracking-wider block">Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                className="w-full bg-surface-container-low border border-outline-variant/50 rounded-lg p-3 text-sm focus:border-primary focus:ring-1 focus:ring-primary transition-all text-on-background placeholder:text-outline-variant/60"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              className="w-full bg-primary hover:bg-primary-container text-on-primary font-bold py-3.5 rounded-lg text-sm transition-all shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
              disabled={loading}
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
