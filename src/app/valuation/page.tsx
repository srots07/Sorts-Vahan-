import type { Metadata } from "next";
import Link from "next/link";
import { ValuationCalculator } from "@/components/ValuationCalculator";

export const metadata: Metadata = {
  title: "Fair Used Vehicle Valuation Calculator India — Car, Bike, Truck & Bus | Sorts Vahan",
  description:
    "Check the fair Direct Owner (P2P) vs. Dealer resale value of your used car, bike, truck, auto, or bus in India. Instant, unbiased, no login or spam calls.",
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Sorts Vahan Used Vehicle Valuation Calculator",
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "Any",
  description:
    "Instant, zero-spam used vehicle resale value and dealer spread estimator for cars, bikes, trucks, autos, and buses in India.",
};

export default function ValuationPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12 space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <div className="space-y-2">
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
          Used Vehicle Valuation Calculator
        </h1>
        <p className="text-sm sm:text-base text-muted max-w-2xl">
          Get an instant resale price estimate for cars, bikes, trucks, autos, and buses based on manufacturing year, kilometers driven, ownership, and condition.
        </p>
      </div>
      <ValuationCalculator />
      <nav aria-label="Related tools" className="flex flex-wrap gap-3 pt-2 text-xs font-semibold">
        <Link href="/emi-calculator" className="rounded-full border border-border bg-surface px-4 py-2 hover:border-cobalt transition">
          Vehicle EMI Calculator →
        </Link>
        <Link href="/used-cars" className="rounded-full border border-border bg-surface px-4 py-2 hover:border-cobalt transition">
          Browse Used Cars →
        </Link>
        <Link href="/vehicle-check" className="rounded-full border border-border bg-surface px-4 py-2 hover:border-cobalt transition">
          Vehicle Check →
        </Link>
        <Link href="/challan-check" className="rounded-full border border-border bg-surface px-4 py-2 hover:border-cobalt transition">
          Challan Check →
        </Link>
      </nav>
    </main>
  );
}
