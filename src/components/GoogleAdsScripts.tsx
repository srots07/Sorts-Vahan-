"use client";

import React, { useEffect, useState } from "react";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { hasCookieConsent } from "@/components/shell/CookieConsent";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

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

/**
 * Loads the Google Ads tag (gtag.js) for conversion tracking when NEXT_PUBLIC_GOOGLE_ADS_ID is set.
 * It shows no ads on the site.
 * Consent defaults are queued before the tag is added to the page.
 */
export function GoogleAdsScripts() {
  const path = usePathname() || "/";
  const [ready, setReady] = useState(false);
  const enabled = !!GOOGLE_ADS_ID && !NO_ADS.test(path);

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
    window.gtag("config", GOOGLE_ADS_ID);
    const t = setTimeout(() => setReady(true), 0);
    return () => clearTimeout(t);
  }, [enabled, ready]);

  useEffect(() => {
    const onChange = () => {
      window.gtag?.("consent", "update", consentSignals());
    };
    window.addEventListener("sv:cookie-consent-changed", onChange);
    return () => window.removeEventListener("sv:cookie-consent-changed", onChange);
  }, []);

  if (!ready) return null;

  return (
    <Script
      id="google-ads-gtag-src"
      async
      strategy="afterInteractive"
      src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GOOGLE_ADS_ID)}`}
    />
  );
}
