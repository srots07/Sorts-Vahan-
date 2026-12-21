import { env } from "@/lib/env";
import { absoluteUrl, DEFAULT_OG_IMAGE, SITE_NAME, siteUrl } from "@/lib/seo";
import { jsonLdString } from "@/lib/utils";
import type { Metadata } from "next";
import { existsSync } from "node:fs";
import path from "node:path";
import { Archivo, Inter } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { MobileNav } from "@/components/shell/MobileNav";
import { CompareProvider } from "@/components/CompareContext";
import { getCitiesAndCurrent, getTargetedAd } from "@/lib/queries";
import { getSelectedLocale } from "@/lib/city";
import { getSession, isAdminRole } from "@/lib/auth";
import { cookies } from "next/headers";
import { CityPickerProvider } from "@/components/shell/CityPicker";
import { CommandPaletteProvider } from "@/components/shell/CommandPalette";
import { LocaleProvider } from "@/components/shell/LocaleContext";
import { THEME_COOKIE } from "@/components/shell/theme";
import { PageEnhancers } from "@/components/shell/PageEnhancers";
import { CookieConsent } from "@/components/shell/CookieConsent";
import { GoogleAdsScripts } from "@/components/GoogleAdsScripts";
import { SiteChromeAds } from "@/components/SiteChromeAds";
import { getRegistrationLocation } from "@/modules/pricing/server/data";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["700", "800"],
  variable: "--font-archivo",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
});

// Header shows /brand/logo.png once it is added to public/; until then the SVG mark.
function logoSrc() {
  return existsSync(path.join(process.cwd(), "public", "brand", "logo.png")) ? "/brand/logo.png?v=2" : null;
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  // "./" resolves to the current path, so every page is self-canonical unless it says otherwise.
  alternates: { canonical: "./" },
  openGraph: { siteName: SITE_NAME, type: "website", locale: "en_IN", url: "./", images: [DEFAULT_OG_IMAGE] },
  twitter: { card: "summary_large_image", images: [DEFAULT_OG_IMAGE] },
  // Search Console ownership (HTML tag method).
  verification: { google: env.GOOGLE_SITE_VERIFICATION },
  title: {
    default: "Sorts Vahan — India's Cars & Bikes Portal",
    template: "%s | Sorts Vahan",
  },
  description:
    "Explore new cars, bikes, scooters and EVs. Check city-wise on-road prices, compare variants, read expert reviews, and book test drives.",
};

function siteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${siteUrl()}/#organization`, name: SITE_NAME, url: siteUrl(), logo: absoluteUrl("/brand/logo.png") },
      { "@type": "WebSite", name: SITE_NAME, url: siteUrl(), publisher: { "@id": `${siteUrl()}/#organization` } },
    ],
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [{ cities, currentCity }, locale, session, cookieStore, registration] = await Promise.all([
    getCitiesAndCurrent(),
    getSelectedLocale(),
    getSession(),
    cookies(),
    getRegistrationLocation(),
  ]);
  const [headerAd, footerAd] = await Promise.all([
    getTargetedAd("HEADER_BANNER", { citySlug: currentCity.slug }),
    getTargetedAd("FOOTER_BANNER", { citySlug: currentCity.slug }),
  ]);
  // Dark first: only an explicit "light" cookie switches it off (rendered server-side, so no flash).
  const dark = cookieStore.get(THEME_COOKIE)?.value !== "light";

  return (
    <html lang={locale} className={`${archivo.variable} ${inter.variable}${dark ? " dark" : ""}`}>
      <body className="min-h-screen flex flex-col antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(siteJsonLd()) }} />
        <LocaleProvider initialLocale={locale}>
          <CityPickerProvider
            // Only popular cities + the current one ship with every page; the picker loads the rest by state.
            cities={cities.filter((c) => c.isPopular || c.id === currentCity.id)}
            current={currentCity}
            registration={{ stateCode: registration.stateCode, stateName: registration.stateName, pin: registration.pin, rto: registration.rto }}
          >
            <CommandPaletteProvider>
              <CompareProvider>
                <Header
                  locale={locale}
                  user={session ? { name: session.name, role: session.role, isStaff: isAdminRole(session.role) } : null}
                  logoSrc={logoSrc()}
                  initialDark={dark}
                />
                <SiteChromeAds slot="header" ad={headerAd} citySlug={currentCity.slug} />
                <main className="flex-1 min-w-0 w-full">{children}</main>
                <SiteChromeAds slot="footer" ad={footerAd} citySlug={currentCity.slug} />
                <Footer locale={locale} />
                <MobileNav />
                <PageEnhancers />
                <CookieConsent />
                <GoogleAdsScripts />
              </CompareProvider>
            </CommandPaletteProvider>
          </CityPickerProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}
