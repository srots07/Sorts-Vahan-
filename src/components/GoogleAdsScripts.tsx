"use client";

import React, { useEffect, useState } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { hasCookieConsent } from "@/components/shell/CookieConsent";

declare global {
  interface Window {
    adsbygoogle?: unknown[] & { requestNonPersonalizedAds?: number };
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

// AdSense shows the ID as "pub-…", the script tag needs "ca-pub-…": accept either.
const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim().replace(/^pub-/, "ca-pub-") || "";
const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim() || "";
const LEAD_LABEL = process.env.NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL?.trim() || "";

/** Counts a sent enquiry as a Google Ads conversion. Does nothing until the ID and label are configured. */
export function trackLeadConversion() {
  if (GOOGLE_ADS_ID && LEAD_LABEL) window.gtag?.("event", "conversion", { send_to: `${GOOGLE_ADS_ID}/${LEAD_LABEL}` });
}

/** Screens with no publisher content, or private data: Google tags are never started there. */
const NO_ADS = /^\/(admin|account|login|register|forgot-password)(\/|$)/;

/** Google Consent Mode v2 signals for the visitor's cookie choice. */
function consentSignals() {
  const ads = hasCookieConsent("advertising") ? "granted" : "denied";
  return {
    ad_storage: ads,
    ad_user_data: ads,
    ad_personalization: ads,
    analytics_storage: hasCookieConsent("analytics") ? "granted" : "denied",
  };
}

function applyAdPersonalisation() {
  window.adsbygoogle = window.adsbygoogle || [];
  window.adsbygoogle.requestNonPersonalizedAds = hasCookieConsent("advertising") ? 0 : 1;
}

/**
 * Loads Google AdSense (auto-ads / display units) and/or Google Ads tag (gtag.js)
 * when NEXT_PUBLIC_ADSENSE_CLIENT or NEXT_PUBLIC_GOOGLE_ADS_ID are configured.
 * Consent defaults are queued before either tag is added to the page.
 */
export function GoogleAdsScripts() {
  const path = usePathname() || "/";
  const [ready, setReady] = useState(false);
  const enabled = !!(ADSENSE_CLIENT || GOOGLE_ADS_ID) && !NO_ADS.test(path);

  useEffect(() => {
    if (!enabled || ready) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      // gtag.js only reads real `arguments` objects, not arrays.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
    window.gtag("consent", "default", consentSignals());
    window.gtag("js", new Date());
    if (GOOGLE_ADS_ID) window.gtag("config", GOOGLE_ADS_ID);
    applyAdPersonalisation();
    const t = setTimeout(() => setReady(true), 0);
    return () => clearTimeout(t);
  }, [enabled, ready]);

  useEffect(() => {
    const onChange = () => {
      window.gtag?.("consent", "update", consentSignals());
      applyAdPersonalisation();
    };
    window.addEventListener("sv:cookie-consent-changed", onChange);
    return () => window.removeEventListener("sv:cookie-consent-changed", onChange);
  }, []);

  if (!ready) return null;

  return (
    <>
      {ADSENSE_CLIENT && (
        <Script
          id="google-adsense-script"
          async
          strategy="afterInteractive"
          src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(ADSENSE_CLIENT)}`}
          crossOrigin="anonymous"
        />
      )}
      {GOOGLE_ADS_ID && (
        <Script
          id="google-ads-gtag-src"
          async
          strategy="afterInteractive"
          src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GOOGLE_ADS_ID)}`}
        />
      )}
    </>
  );
}

/** Responsive Google AdSense display unit; renders nothing unless client + slot are configured. */
export function GoogleAdUnit({
  slot,
  format = "auto",
  className = "",
}: {
  slot?: string;
  format?: "auto" | "fluid" | "rectangle" | "horizontal";
  className?: string;
}) {
  const adSlot = (slot || process.env.NEXT_PUBLIC_ADSENSE_SLOT || "").trim();

  useEffect(() => {
    if (!ADSENSE_CLIENT || !adSlot) return;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      /* ignore duplicate push during fast refresh */
    }
  }, [adSlot]);

  if (!ADSENSE_CLIENT || !adSlot) return null;

  return (
    <div className={`rounded-[14px] border border-border bg-surface p-2 overflow-hidden has-[ins[data-ad-status=unfilled]]:hidden ${className}`}>
      <span className="block text-center text-xs uppercase tracking-wider text-muted">Advertisement</span>
      <ins
        className="adsbygoogle block"
        style={{ display: "block" }}
        data-ad-client={ADSENSE_CLIENT}
        data-ad-slot={adSlot}
        data-ad-format={format}
        data-full-width-responsive="true"
      />
    </div>
  );
}

