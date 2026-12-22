"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { safeNext } from "@/lib/safe-next";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Mail } from "lucide-react";
import { AuthSplitLayout, GoogleIcon } from "@/components/auth/AuthSplitLayout";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const urlError = searchParams.get("error") || "";

  const [mode, setMode] = useState<"password" | "otp">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [requires2fa, setRequires2fa] = useState(false);

  const [otpSent, setOtpSent] = useState(false);
  const [emailCode, setEmailCode] = useState("");
  const [devCodeHint, setDevCodeHint] = useState("");

  const [error, setError] = useState(urlError);
  const [loading, setLoading] = useState(false);

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, ...(requires2fa ? { totpCode } : {}) }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.requires2fa) setRequires2fa(true);
        throw new Error(data.error || "Login failed");
      }
      if (data.requires2fa) {
        setRequires2fa(true);
        return;
      }
      if (data.requires2faSetup) {
        router.push("/admin/setup-2fa");
        router.refresh();
        return;
      }
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const sendOtpCode = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/email-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", email, purpose: "LOGIN" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send code");
      setOtpSent(true);
      if (data.devCode) setDevCodeHint(data.devCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send code");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtpCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/email-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", email, code: emailCode, purpose: "LOGIN" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed");
      router.push(next === "/" ? "/account" : next);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitLayout>
      <div className="space-y-5">
        <div className="space-y-1">
          <h1 className="font-display font-extrabold text-3xl text-foreground">Sign in</h1>
          <p className="text-xs text-muted">
            New to Sorts Vahan?{" "}
            <Link href="/register" className="font-semibold text-cobalt hover:underline">
              Create an account
            </Link>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-surface-2 border border-border text-xs font-semibold">
          <button
            type="button"
            onClick={() => { setMode("password"); setError(""); }}
            className={`h-8 rounded-lg transition-colors ${mode === "password" ? "bg-surface text-foreground shadow-sm" : "text-muted"}`}
          >
            Password
          </button>
          <button
            type="button"
            onClick={() => { setMode("otp"); setError(""); }}
            className={`h-8 rounded-lg transition-colors flex items-center justify-center gap-1 ${mode === "otp" ? "bg-surface text-foreground shadow-sm" : "text-muted"}`}
          >
            <Mail className="w-3.5 h-3.5" />
            Email OTP
          </button>
        </div>

        {mode === "password" ? (
          <form onSubmit={submitPassword} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-3.5 rounded-lg bg-surface-2 border border-border focus:outline-none focus:ring-2 focus:ring-cobalt/35"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold">Password</label>
                <Link href="/forgot-password" className="text-xs text-cobalt hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full h-11 pl-3.5 pr-10 rounded-lg bg-surface-2 border border-border focus:outline-none focus:ring-2 focus:ring-cobalt/35"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            {requires2fa && (
              <div className="p-3 rounded-lg bg-cobalt/10 border border-cobalt/30 space-y-1.5">
                <label className="block text-xs font-bold text-cobalt">Authenticator 2FA Code</label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="6-digit code or recovery code"
                  className="w-full h-10 px-3 rounded-lg bg-surface border border-border text-sm"
                />
              </div>
            )}
            {error && <p className="text-xs font-semibold text-danger">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-lg bg-cobalt text-white font-semibold hover:opacity-95 disabled:opacity-60"
            >
              {loading ? "Signing in..." : requires2fa ? "Verify 2FA & Sign in" : "Sign in"}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyOtpCode} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold mb-1">Email Address</label>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="flex-1 h-11 px-3.5 rounded-lg bg-surface-2 border border-border"
                />
                <button
                  type="button"
                  disabled={loading || !email}
                  onClick={sendOtpCode}
                  className="px-4 h-11 rounded-lg bg-surface-2 border border-border font-semibold text-xs hover:bg-surface disabled:opacity-50"
                >
                  {otpSent ? "Resend" : "Send Code"}
                </button>
              </div>
            </div>

            {otpSent && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold">6-digit Email Code</label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  value={emailCode}
                  onChange={(e) => setEmailCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="w-full h-11 px-3 rounded-lg bg-surface-2 border border-border tracking-widest font-mono"
                />
                {devCodeHint && (
                  <p className="text-xs text-amber-600 font-mono">Dev OTP code: {devCodeHint}</p>
                )}
              </div>
            )}

            {error && <p className="text-xs font-semibold text-danger">{error}</p>}

            {otpSent && (
              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-lg bg-cobalt text-white font-semibold hover:opacity-95 disabled:opacity-60"
              >
                {loading ? "Verifying..." : "Verify & Sign in"}
              </button>
            )}
          </form>
        )}

        <div className="flex items-center gap-3 text-xs text-muted">
          <div className="h-px flex-1 bg-border" />
          <span>Or continue with</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        <button
          type="button"
          onClick={() => {
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- /api/auth/google is an API route (OAuth redirect), not a page
            window.location.href = "/api/auth/google";
          }}
          className="flex items-center justify-center gap-2.5 w-full h-11 rounded-lg border border-border bg-surface-2 hover:bg-surface font-semibold text-sm text-foreground transition-colors"
        >
          <GoogleIcon />
          <span>Google</span>
        </button>
      </div>
    </AuthSplitLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-16 text-sm text-muted">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}
