import type { Metadata } from "next";
import { assertLegalConfigForProduction, hasUnfilledLegalPlaceholders } from "@/config/legal";
import { PRIVACY_DOC } from "@/content/legal/privacy";
import { LegalPage } from "@/components/legal/LegalPage";
import { env } from "@/lib/env";
import { getSelectedLocale } from "@/lib/city";

export const metadata: Metadata = {
  title: "Privacy Policy & Data Protection",
  description: "Read how Sorts Vahan collects, uses, shares and protects your personal data and privacy preferences under India's DPDP Act and applicable laws.",
  alternates: {
    canonical: `${env.NEXT_PUBLIC_SITE_URL}/privacy`,
  },
};

export default async function PrivacyPage() {
  assertLegalConfigForProduction();
  const locale = await getSelectedLocale();
  const showPlaceholderBanner = process.env.NODE_ENV !== "production" && hasUnfilledLegalPlaceholders();

  return (
    <LegalPage
      doc={PRIVACY_DOC}
      locale={locale}
      showPlaceholderBanner={showPlaceholderBanner}
    />
  );
}
