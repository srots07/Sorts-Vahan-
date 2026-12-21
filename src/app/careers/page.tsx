import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { InfoPage } from "@/components/info/InfoPage";

export const metadata: Metadata = pageMeta({
  title: "Careers",
  description: "Careers at Sorts Vahan.",
  path: "/careers",
  noindex: true, // no open roles listed yet: too thin to index
});

export default function CareersPage() {
  return (
    <InfoPage title="Careers">
      <p>We&apos;re building India&apos;s most useful automotive marketplace. Open roles will be listed on this page.</p>
    </InfoPage>
  );
}
