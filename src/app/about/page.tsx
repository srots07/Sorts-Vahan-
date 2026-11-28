import { InfoPage } from "@/components/info/InfoPage";

export const metadata = { title: "About us" };

export default function AboutPage() {
  return (
    <InfoPage title="About Sorts Vahan">
      <p>Sorts Vahan helps people in India choose their next car or bike with confidence.</p>
      <p>
        We show <strong>city-wise on-road prices</strong> (ex-showroom, RTO, insurance and fees), full photo galleries in every colour, side-by-side
        comparisons, expert reviews and the latest launches — all in one place.
      </p>
    </InfoPage>
  );
}
