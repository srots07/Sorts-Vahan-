"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { trackLeadConversion } from "@/components/GoogleAdsScripts";
import { X, CheckCircle2, ShieldCheck } from "lucide-react";

type Kind = "OFFER" | "TEST_DRIVE" | "ONROAD" | "LOAN";

const TITLES: Record<Kind, string> = {
  OFFER: "Get the best offer",
  TEST_DRIVE: "Book a test drive / ride",
  ONROAD: "Get the on-road price",
  LOAN: "Get EMI & loan offers",
};

/**
 * Lead form with phone OTP: details → send code → verify → submit.
 * The lead API only accepts submissions carrying a fresh OTP token for the same phone.
 */
export function LeadModal({
  open,
  onClose,
  kind,
  modelId,
  modelName,
  cityId,
  cityName,
  variants,
  title,
  source = "model-modal",
}: {
  open: boolean;
  onClose: () => void;
  kind: Kind;
  modelId: string;
  modelName: string;
  cityId: string;
  cityName: string;
  variants: Array<{ id: string; name: string }>;
  title?: string;
  source?: string;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [variantId, setVariantId] = useState(variants[0]?.id || "");
  const [consent, setConsent] = useState(true);
  const [step, setStep] = useState<"details" | "otp" | "done">("details");
  const [otp, setOtp] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("input,select,button")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  const post = async (url: string, body: unknown) => {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Something went wrong");
    return data;
  };

  const sendCode = async () => {
    setError("");
    if (name.trim().length < 2) return setError("Please enter your name.");
    if (!/^[6-9]\d{9}$/.test(phone.trim())) return setError("Enter a valid 10-digit Indian mobile number.");
    setLoading(true);
    try {
      const d = await post("/api/otp", { action: "send", phone: phone.trim() });
      setDevCode(d.devCode ?? null);
      setStep("otp");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send the code");
    } finally {
      setLoading(false);
    }
  };

  const verifyAndSubmit = async () => {
    setError("");
    setLoading(true);
    try {
      const { token } = await post("/api/otp", { action: "verify", phone: phone.trim(), code: otp.trim() });
      await post("/api/leads", {
        kind,
        modelId,
        variantId: variantId || undefined,
        cityId,
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        consent,
        source,
        otpToken: token,
      });
      trackLeadConversion();
      setStep("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const input = "w-full h-11 px-3 rounded-[14px] bg-surface-2 border border-border text-sm text-foreground";

  // Portal to <body>: inside a scrolling card rail, "fixed" would be clipped to the rail.
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[70] bg-black/60 flex items-end sm:items-center justify-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full sm:max-w-md rounded-t-[24px] sm:rounded-[14px] border border-border bg-surface p-6 shadow-2xl relative max-h-[92vh] overflow-y-auto"
      >
        <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-full hover:bg-surface-2" aria-label="Close">
          <X className="w-5 h-5" />
        </button>

        {step === "done" ? (
          <div className="py-6 text-center space-y-3" role="status">
            <CheckCircle2 className="w-12 h-12 text-success mx-auto" aria-hidden="true" />
            <h3 id={titleId} className="font-display font-bold text-xl">Request confirmed</h3>
            <p className="text-sm text-muted">
              A partner dealer in <strong className="text-foreground">{cityName}</strong> will contact you about the{" "}
              <strong className="text-foreground">{modelName}</strong>.
            </p>
            <button onClick={onClose} className="mt-2 rounded-full bg-cta text-white px-6 py-2.5 text-sm font-semibold">
              Done
            </button>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (step === "details") sendCode();
              else verifyAndSubmit();
            }}
            className="space-y-4"
          >
            <div className="pr-8">
              <span className="text-xs font-bold uppercase tracking-wider text-accent">{cityName}</span>
              <h3 id={titleId} className="font-display font-bold text-xl mt-0.5">{title ?? TITLES[kind]}</h3>
              <p className="text-xs text-muted mt-0.5">{modelName}</p>
            </div>

            {step === "details" ? (
              <>
                {variants.length > 0 && (
                  <label className="block">
                    <span className="block text-xs font-semibold mb-1">Variant</span>
                    <select value={variantId} onChange={(e) => setVariantId(e.target.value)} className={input}>
                      {variants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="block">
                  <span className="block text-xs font-semibold mb-1">Full name</span>
                  <input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={input} />
                </label>
                <label className="block">
                  <span className="block text-xs font-semibold mb-1">Mobile number</span>
                  <input
                    required
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={10}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                    placeholder="10-digit mobile number"
                    className={input}
                  />
                </label>
                <label className="block">
                  <span className="block text-xs font-semibold mb-1">Email (optional)</span>
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={input} />
                </label>
                <label className="flex items-start gap-2 text-xs text-muted">
                  <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required className="mt-0.5" />
                  <span>I agree to be contacted by Sorts Vahan and partner dealers about this request.</span>
                </label>
              </>
            ) : (
              <div className="p-3 rounded-[14px] bg-accent-soft border border-border space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-accent">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" /> Enter the 6-digit code sent to +91 {phone}
                </div>
                <input
                  required
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  aria-label="One-time code"
                  className={`${input} tracking-[0.4em] font-semibold`}
                />
                {devCode && <p className="text-xs text-muted">Development mode — code: <strong>{devCode}</strong></p>}
                <div className="flex justify-between text-xs">
                  <button type="button" className="text-accent font-semibold" onClick={() => setStep("details")}>
                    Change number
                  </button>
                  <button type="button" className="text-accent font-semibold disabled:opacity-50" disabled={loading} onClick={sendCode}>
                    Resend code
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p className="text-xs font-semibold text-danger" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-12 rounded-full bg-cta text-white font-semibold text-sm transition hover:brightness-110 disabled:opacity-50"
            >
              {loading ? "Please wait…" : step === "details" ? "Send OTP" : "Verify & submit"}
            </button>
            <p className="text-xs text-muted text-center leading-relaxed">
              By submitting, you agree to share these details with the selected dealer/manufacturer so they can contact you. See our{" "}
              <Link href="/privacy" className="text-cobalt font-semibold hover:underline" onClick={onClose}>
                Privacy policy
              </Link>
              .
            </p>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
