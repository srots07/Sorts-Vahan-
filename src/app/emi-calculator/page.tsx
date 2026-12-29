import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StandaloneEmiCalculator } from "@/components/StandaloneEmiCalculator";

export const metadata: Metadata = {
  title: "Zero-Spam Vehicle EMI & Loan Calculator India — Car, Bike, Truck & Bus | Sorts Vahan",
  description:
    "Calculate monthly EMI, total interest, TCS, and compare indicative bank loan offers for cars, bikes, trucks, autos, and buses in India. No phone number or login required.",
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Sorts Vahan Vehicle EMI & Loan Calculator",
  applicationCategory: "FinanceApplication",
  operatingSystem: "Any",
  description:
    "Instant, zero-spam vehicle EMI and loan calculator for cars, bikes, trucks, autos, and buses in India.",
};

export default function EmiCalculatorPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12 space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <div className="space-y-2">
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
          Vehicle EMI &amp; Loan Calculator
        </h1>
        <p className="text-sm sm:text-base text-muted max-w-2xl">
          Plan your vehicle purchase across cars, two-wheelers, trucks, autos, and buses. Adjust down payment, interest rate, and tenure to estimate your monthly EMI.
        </p>
      </div>
      <Suspense fallback={<div className="rounded-[14px] border border-border bg-surface p-6 text-sm text-muted">Loading calculator...</div>}>
        <StandaloneEmiCalculator />
      </Suspense>
      <nav aria-label="Related tools" className="flex flex-wrap gap-3 pt-2 text-xs font-semibold">
        <Link href="/valuation" className="rounded-full border border-border bg-surface px-4 py-2 hover:border-cobalt transition">
          Used Vehicle Valuation →
        </Link>
        <Link href="/new-cars" className="rounded-full border border-border bg-surface px-4 py-2 hover:border-cobalt transition">
          Browse New Cars →
        </Link>
        <Link href="/used-cars" className="rounded-full border border-border bg-surface px-4 py-2 hover:border-cobalt transition">
          Browse Used Cars →
        </Link>
        <Link href="/compare" className="rounded-full border border-border bg-surface px-4 py-2 hover:border-cobalt transition">
          Compare Vehicles →
        </Link>
      </nav>
    </main>
  );
}
