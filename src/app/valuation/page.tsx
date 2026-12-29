import type { Metadata } from "next";
import { ValuationCalculator } from "@/components/ValuationCalculator";

export const metadata: Metadata = {
  title: "Used Vehicle Valuation Calculator — Car, Bike, Truck, Auto & Bus | Sorts Vahan",
  description:
    "Check the estimated resale value of your used car, bike, scooter, truck, auto, or bus in India based on age, kilometers driven, ownership, and condition.",
};

export default function ValuationPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-12 space-y-6">
      <div className="space-y-2">
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl">
          Used Vehicle Valuation Calculator
        </h1>
        <p className="text-sm sm:text-base text-muted max-w-2xl">
          Get an instant resale price estimate for cars, bikes, trucks, autos, and buses based on manufacturing year, kilometers driven, ownership, and condition.
        </p>
      </div>
      <ValuationCalculator />
    </main>
  );
}
