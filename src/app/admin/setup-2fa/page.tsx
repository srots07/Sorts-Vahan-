"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ShieldAlert, CheckCircle2, Copy } from "lucide-react";

export default function Mandatory2faSetupPage() {
  const router = useRouter();
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [manualKey, setManualKey] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // 2FA is already on and this session's check is older than 12 hours: confirm a current code instead of setup.
  const [reverify, setReverify] = useState(false);

  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    fetch("/api/admin/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "setup2fa" }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.disabled) {
          router.replace(d.redirect || "/admin");
          return;
        }
        if (d.qrDataUrl) {
          setQrUrl(d.qrDataUrl);
          setManualKey(d.manualKey);
        } else if (d.reverify) {
          setReverify(true);
        } else if (d.error) {
          setError(d.error);
        }
      })
      .catch(() => setError("Failed to initialize 2FA setup"));
  }, [router]);

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: reverify ? "reverify2fa" : "verify2fa", code: code.trim() }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Verification failed");
      if (reverify) {
        router.push("/admin");
        router.refresh();
        return;
      }
      setRecoveryCodes(d.recoveryCodes || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <div className="rounded-[14px] border border-border bg-surface p-6 space-y-5 shadow-lg">
        <div className="flex items-center gap-2 text-coral">
          <ShieldAlert className="w-6 h-6" />
          <h1 className="font-display font-extrabold text-2xl text-foreground">
            {reverify ? "Confirm it's you" : "Mandatory Admin 2FA Setup"}
          </h1>
        </div>
        <p className="text-xs text-muted">
          {reverify
            ? "For security, admins confirm their authenticator code every 12 hours. Enter the current code (or one of your recovery codes) to continue."
            : "Two-factor authentication is required for all Sorts Vahan admin roles before accessing the dashboard."}
        </p>

        {recoveryCodes ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-success font-bold text-sm">
              <CheckCircle2 className="w-5 h-5" /> 2FA Enabled! Save Your 10 One-Time Recovery Codes
            </div>
            <p className="text-xs text-muted">
              These codes are shown <strong>only once</strong>. Store them securely — each code can be used once if you lose your authenticator app.
            </p>
            <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-surface-2 font-mono text-xs">
              {recoveryCodes.map((c) => (
                <div key={c} className="px-2 py-1 rounded bg-surface border border-border text-center">{c}</div>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(recoveryCodes.join("\n"))}
                className="inline-flex items-center gap-1 rounded-[10px] border border-border px-4 py-2.5 text-xs font-bold"
              >
                <Copy className="w-3.5 h-3.5" /> Copy All
              </button>
              <button
                type="button"
                onClick={() => {
                  router.push("/admin");
                  router.refresh();
                }}
                className="flex-1 rounded-[10px] bg-cobalt text-white py-2.5 text-xs font-bold"
              >
                Continue to Admin Dashboard →
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={verify} className="space-y-4 text-xs">
            {qrUrl && (
              <div className="p-4 rounded-xl bg-surface-2 flex flex-col items-center gap-3">
                <Image src={qrUrl} alt="2FA QR Code" width={160} height={160} unoptimized className="w-40 h-40 bg-white p-2 rounded-lg" />
                <div className="font-mono text-[11px] break-all text-center">Manual key: {manualKey}</div>
              </div>
            )}
            <div>
              <label htmlFor="twofa-code" className="font-bold block mb-1">
                {reverify ? "6-digit code or recovery code" : "Enter 6-digit code from Authenticator app"}
              </label>
              <input
                id="twofa-code"
                required
                autoComplete="one-time-code"
                inputMode={reverify ? "text" : "numeric"}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="w-full h-11 px-3 rounded-[10px] bg-surface-2 border border-border text-sm"
              />
            </div>
            {error && <p className="text-danger font-bold">{error}</p>}
            <button type="submit" disabled={loading} className="w-full h-11 rounded-[10px] bg-cobalt text-white font-bold">
              {loading ? "Verifying..." : reverify ? "Continue" : "Verify & Enable 2FA"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

