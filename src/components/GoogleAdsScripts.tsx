"use client";

import React, { useEffect } from "react";
import Script from "next/script";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
    dataLayer?: unknown[];
  }
}

const ADSENSE_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT?.trim() || "";
const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID?.trim() || "";

/**
 * Loads Google AdSense (auto-ads / display units) and/or Google Ads tag (gtag.js)
 * when NEXT_PUBLIC_ADSENSE_CLIENT or NEXT_PUBLIC_GOOGLE_ADS_ID are configured.
 */
export function GoogleAdsScripts() {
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
        <>
          <Script
            id="google-ads-gtag-src"
            async
            strategy="afterInteractive"
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GOOGLE_ADS_ID)}`}
          />
          <Script id="google-ads-gtag-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${GOOGLE_ADS_ID}');
            `}
          </Script>
        </>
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
    <div className={`rounded-[14px] border border-border bg-surface p-2 overflow-hidden ${className}`}>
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

