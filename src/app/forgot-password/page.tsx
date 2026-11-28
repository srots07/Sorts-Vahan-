"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound } from "lucide-react";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [devCodeHint, setDevCodeHint] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const sendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/email-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send", email, purpose: "RESET_PASSWORD" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not send reset code");
      setSent(true);
      if (data.devCode) setDevCodeHint(data.devCode);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset code");
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Password reset failed");
      setMessage("Password updated! Redirecting to sign in...");
      setTimeout(() => router.push("/login"), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password reset failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-[14px] border border-border bg-surface p-6 space-y-5 shadow-lg">
        <div className="flex items-center gap-2 text-cobalt">
          <KeyRound className="w-6 h-6" />
          <h1 className="font-display font-extrabold text-2xl text-foreground">Reset Password</h1>
        </div>

        {!sent ? (
          <form onSubmit={sendCode} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-semibold mb-1">Registered Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-11 px-3 rounded-[10px] bg-surface-2 border border-border"
              />
            </div>
            {error && <p className="text-xs font-semibold text-danger">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-[10px] bg-cobalt text-white font-semibold hover:opacity-95 disabled:opacity-60"
            >
              {loading ? "Sending code..." : "Send Reset Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={resetPassword} className="space-y-4 text-sm">
            <p className="text-xs text-muted">
              Enter the 6-digit code sent to <span className="font-semibold text-foreground">{email}</span>.
            </p>
            {devCodeHint && <p className="text-xs font-mono text-amber-600">Dev reset code: {devCodeHint}</p>}
            <div>
              <label className="block text-xs font-semibold mb-1">6-digit Code</label>
              <input
                type="text"
                inputMode="numeric"
                required
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full h-11 px-3 rounded-[10px] bg-surface-2 border border-border font-mono tracking-widest"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full h-11 px-3 rounded-[10px] bg-surface-2 border border-border"
              />
            </div>
            {error && <p className="text-xs font-semibold text-danger">{error}</p>}
            {message && <p className="text-xs font-semibold text-emerald-600">{message}</p>}
            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-[10px] bg-cobalt text-white font-semibold hover:opacity-95 disabled:opacity-60"
            >
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        )}

        <div className="text-center text-xs text-muted pt-2 border-t border-border">
          <Link href="/login" className="font-semibold text-cobalt hover:underline">
            Back to Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

