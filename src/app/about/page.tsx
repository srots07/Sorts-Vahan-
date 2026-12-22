import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { InfoPage } from "@/components/info/InfoPage";

export const metadata: Metadata = pageMeta({
  title: "About Us — Vehicle Price & Specs Portal",
  description: "Learn what Sorts Vahan does and how we present verified city-wise on-road vehicle prices, variants, mileage and specifications across India.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <InfoPage title="About Sorts Vahan">
      <p>
        <strong>Sorts Vahan — Smarter Choices, Better Rides</strong> helps buyers and fleet operators across India choose the right{" "}
        <strong>Car, Bike, Commercial Truck, Pickup, Mini Truck, Tipper, Trailer, or 3-Wheeler Auto / EV Auto</strong> with confidence.
      </p>
      <p>
        We provide transparent <strong>city-wise on-road prices</strong> (ex-showroom, RTO, insurance, permit, and fees), verified vehicle
        specifications, side-by-side comparisons, Automobile News Live coverage, and direct dealer enquiries — all in one place.
      </p>
      <p>
        <strong>Contact Email:</strong>{" "}
        <a href="mailto:srotsadmin@gmail.com" className="text-accent font-semibold hover:underline">
          srotsadmin@gmail.com
        </a>
        <br />
        <strong>YouTube:</strong>{" "}
        <a href="https://www.youtube.com/@sorts_vahan" target="_blank" rel="noopener noreferrer" className="text-accent font-semibold hover:underline">
          youtube.com/@sorts_vahan
        </a>
      </p>
    </InfoPage>
  );
}
