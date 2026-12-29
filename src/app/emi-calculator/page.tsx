import type { Metadata } from "next";
import { StandaloneEmiCalculator } from "@/components/StandaloneEmiCalculator";

export const metadata: Metadata = {
  title: "Vehicle EMI & Loan Calculator — Car, Bike, Truck, Auto & Bus | Sorts Vahan",
  description:
    "Calculate monthly EMI, total interest, and compare indicative bank loan offers for cars, bikes, scooters, trucks, autos, and buses across India.",
};

export default function EmiCalculatorPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12 space-y-6">
      <div className="space-y-2">
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
          Vehicle EMI &amp; Loan Calculator
        </h1>
        <p className="text-sm sm:text-base text-muted max-w-2xl">
          Plan your vehicle purchase across cars, two-wheelers, trucks, autos, and buses. Adjust down payment, interest rate, and tenure to estimate your monthly EMI.
        </p>
      </div>
      <StandaloneEmiCalculator />
    </main>
  );
}
