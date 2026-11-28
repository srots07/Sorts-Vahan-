"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, phone: phone.trim() || undefined, acceptTerms }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed");
      router.push("/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="rounded-[14px] border border-border bg-surface p-6 space-y-5 shadow-lg">
        <div className="flex items-center gap-2 text-cobalt">
          <UserPlus className="w-6 h-6" />
          <h1 className="font-display font-extrabold text-2xl text-foreground">Create your account</h1>
        </div>

        <button
          type="button"
          onClick={() => window.location.assign("/api/auth/google")}
          className="flex items-center justify-center gap-2 w-full h-11 rounded-[10px] border border-border bg-surface-2 hover:bg-surface font-semibold text-sm text-foreground transition-colors"
        >
          Continue with Google
        </button>

        <form onSubmit={submit} className="space-y-4 text-sm">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              className="w-full h-11 px-3 rounded-[10px] bg-surface-2 border border-border"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="aarav@example.com"
              className="w-full h-11 px-3 rounded-[10px] bg-surface-2 border border-border"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Mobile Number (optional)</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit Indian mobile (optional)"
              className="w-full h-11 px-3 rounded-[10px] bg-surface-2 border border-border"
            />
            <p className="text-[11px] text-muted mt-1">SMS verification will activate after TRAI DLT approval.</p>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full h-11 px-3 rounded-[10px] bg-surface-2 border border-border"
            />
          </div>

          <label className="flex items-start gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => setAcceptTerms(e.target.checked)}
              className="mt-0.5"
            />
            <span>I accept Sorts Vahan&apos;s Privacy Policy &amp; Terms (India DPDP Act compliant).</span>
          </label>

          {error && <p className="text-xs font-semibold text-danger">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-[10px] bg-cobalt text-white font-semibold hover:opacity-95 disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <div className="text-center text-xs text-muted pt-2 border-t border-border">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-cobalt hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}

