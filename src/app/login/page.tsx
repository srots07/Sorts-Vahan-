"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [requires2fa, setRequires2fa] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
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

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-[14px] border border-border bg-surface p-6 space-y-5 shadow-lg">
        <div className="flex items-center gap-2 text-cobalt">
          <ShieldCheck className="w-6 h-6" />
          <h1 className="font-display font-extrabold text-2xl text-foreground">Sign in to Sorts Vahan</h1>
        </div>

        <form onSubmit={submit} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@gaadihub.in"
              className="w-full h-11 px-3 rounded-[10px] bg-surface-2 border border-border"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-11 px-3 rounded-[10px] bg-surface-2 border border-border"
            />
          </div>
          {requires2fa && (
            <div className="p-3 rounded-[10px] bg-cobalt/10 border border-cobalt/30 space-y-1.5">
              <label className="block text-xs font-bold text-cobalt">Authenticator 2FA Code</label>
              <input
                type="text"
                inputMode="numeric"
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="6-digit code from Authenticator app"
                className="w-full h-10 px-3 rounded-lg bg-surface border border-border text-sm"
              />
            </div>
          )}
          {error && <p className="text-xs font-semibold text-danger">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-[10px] bg-cobalt hover:bg-cobalt-hover text-white font-bold transition"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="border-t border-border pt-4 space-y-2 text-xs">
          <div className="font-bold text-muted uppercase">Accounts (Click to Fill)</div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail("admin@gaadihub.in");
                setPassword("Admin@123");
              }}
              className="rounded-lg bg-cobalt/10 text-cobalt hover:bg-cobalt hover:text-white px-3 py-2 font-bold transition"
            >
              Admin Account
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail("rahul@example.com");
                setPassword("User@123");
              }}
              className="rounded-lg bg-surface-2 hover:bg-cobalt hover:text-white px-3 py-2 font-bold transition"
            >
              Customer Account
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-muted">Loading...</div>}>
      <LoginForm />
    </Suspense>
  );
}

