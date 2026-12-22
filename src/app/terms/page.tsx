import type { Metadata } from "next";
import { assertLegalConfigForProduction, hasUnfilledLegalPlaceholders } from "@/config/legal";
import { TERMS_DOC } from "@/content/legal/terms";
import { LegalPage } from "@/components/legal/LegalPage";
import { env } from "@/lib/env";
import { getSelectedLocale } from "@/lib/city";

export const metadata: Metadata = {
  title: "Terms of Use & Service Guidelines",
  description: "Read the terms of use governing access to and use of the Sorts Vahan website, vehicle pricing tools, comparison features and dealer services.",
  alternates: {
    canonical: `${env.NEXT_PUBLIC_SITE_URL}/terms`,
  },
};

export default async function TermsPage() {
  assertLegalConfigForProduction();
  const locale = await getSelectedLocale();
  const showPlaceholderBanner = process.env.NODE_ENV !== "production" && hasUnfilledLegalPlaceholders();

  return (
    <LegalPage
      doc={TERMS_DOC}
      locale={locale}
      showPlaceholderBanner={showPlaceholderBanner}
    />
  );
}
