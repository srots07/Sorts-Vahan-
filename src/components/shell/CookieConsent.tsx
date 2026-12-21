"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

export const COOKIE_CONSENT_NAME = "sv_cookie_consent";
const SIX_MONTHS_SECONDS = 60 * 60 * 24 * 180;

export interface CookieConsentState {
  essential: true;
  analytics: boolean;
  advertising: boolean;
  updatedAt: string;
}

export function readCookieConsent(): CookieConsentState | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${COOKIE_CONSENT_NAME}=`));
  if (!match) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(match.split("=").slice(1).join("="))) as Partial<CookieConsentState>;
    return {
      essential: true,
      analytics: parsed.analytics === true,
      advertising: parsed.advertising === true,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function hasCookieConsent(kind: "analytics" | "advertising"): boolean {
  const state = readCookieConsent();
  if (!state) return false;
  return state[kind] === true;
}

function saveCookieConsent(analytics: boolean, advertising: boolean) {
  const payload: CookieConsentState = {
    essential: true,
    analytics,
    advertising,
    updatedAt: new Date().toISOString(),
  };
  const secure = typeof window !== "undefined" && window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE_CONSENT_NAME}=${encodeURIComponent(JSON.stringify(payload))}; Max-Age=${SIX_MONTHS_SECONDS}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new CustomEvent("sv:cookie-consent-changed", { detail: payload }));
}

export function CookieConsent() {
  const [open, setOpen] = useState(false);
  const [customising, setCustomising] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [advertising, setAdvertising] = useState(false);

  useEffect(() => {
    const existing = readCookieConsent();
    if (!existing) {
      const t = setTimeout(() => setOpen(true), 0);
      return () => clearTimeout(t);
    }
    const onOpen = () => {
      const current = readCookieConsent();
      if (current) {
        setAnalytics(current.analytics);
        setAdvertising(current.advertising);
      }
      setCustomising(true);
      setOpen(true);
    };
    window.addEventListener("sv:open-cookie-settings", onOpen);
    return () => window.removeEventListener("sv:open-cookie-settings", onOpen);
  }, []);

  useEffect(() => {
    const onOpen = () => {
      const current = readCookieConsent();
      if (current) {
        setAnalytics(current.analytics);
        setAdvertising(current.advertising);
      }
      setCustomising(true);
      setOpen(true);
    };
    window.addEventListener("sv:open-cookie-settings", onOpen);
    return () => window.removeEventListener("sv:open-cookie-settings", onOpen);
  }, []);

  if (!open) return null;

  return (
    <div
      data-cookie-banner
      role="dialog"
      aria-label="Cookie preferences"
      className={`no-print fixed inset-x-0 bottom-0 z-50 max-h-[80vh] overflow-y-auto border-t border-border bg-surface px-4 py-3 shadow-2xl ${
        customising ? "space-y-3" : "lg:flex lg:items-center lg:justify-center lg:gap-6"
      }`}
    >
      <div className="space-y-1">
        <h2 className="font-display font-bold text-sm text-foreground">Cookie preferences</h2>
        <p className="text-xs text-muted leading-relaxed">
          We use essential cookies to keep Sorts Vahan working, and optional analytics and advertising cookies only with your consent.{" "}
          <Link href="/privacy#cookies" className="text-cobalt font-semibold hover:underline">
            Privacy policy
          </Link>
        </p>
      </div>

      {customising && (
        <div className="space-y-2 rounded-[14px] border border-border bg-surface-2 p-3 text-xs">
          <label className="flex items-center justify-between gap-3">
            <div>
              <span className="font-semibold text-foreground block">Essential</span>
              <span className="text-muted">Login, selected city, language and theme. Always active.</span>
            </div>
            <input type="checkbox" checked disabled className="accent-cobalt" />
          </label>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <span className="font-semibold text-foreground block">Analytics</span>
              <span className="text-muted">Helps us understand page usage and improve the site.</span>
            </div>
            <input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} className="accent-cobalt" />
          </label>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <span className="font-semibold text-foreground block">Advertising</span>
              <span className="text-muted">Measures campaign performance and relevant offers.</span>
            </div>
            <input type="checkbox" checked={advertising} onChange={(e) => setAdvertising(e.target.checked)} className="accent-cobalt" />
          </label>
        </div>
      )}

      <div className="mt-2 lg:mt-0 flex flex-wrap items-center justify-end gap-2 text-xs shrink-0">
        <button
          type="button"
          onClick={() => setCustomising((v) => !v)}
          className="px-3.5 h-9 rounded-lg border border-border bg-surface-2 hover:bg-surface font-semibold text-foreground"
        >
          {customising ? "Hide options" : "Customise"}
        </button>
        <button
          type="button"
          onClick={() => {
            saveCookieConsent(false, false);
            setOpen(false);
          }}
          className="px-4 h-9 rounded-lg border border-border bg-surface-2 hover:bg-surface font-semibold text-foreground"
        >
          Reject non-essential
        </button>
        {customising ? (
          <button
            type="button"
            onClick={() => {
              saveCookieConsent(analytics, advertising);
              setOpen(false);
            }}
            className="px-4 h-9 rounded-lg bg-cobalt text-white font-semibold hover:opacity-95"
          >
            Save preferences
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              saveCookieConsent(true, true);
              setOpen(false);
            }}
            className="px-4 h-9 rounded-lg bg-cobalt text-white font-semibold hover:opacity-95"
          >
            Accept all
          </button>
        )}
      </div>
    </div>
  );
}

