import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { InfoPage } from "@/components/info/InfoPage";
import { ContactForm } from "@/components/info/ContactForm";

export const metadata: Metadata = pageMeta({
  title: "Advertise With Us",
  description: "Reach in-market vehicle buyers with clearly labelled sponsored placements on Sorts Vahan.",
  path: "/advertise",
});

export default function AdvertisePage() {
  return (
    <InfoPage title="Advertise with us">
      <p>Reach in-market car and bike buyers with clearly labelled sponsored placements on the home page, listings, model pages, news and search.</p>
      <p>
        Every ad is marked <strong>Ad</strong> and can be targeted by city and vehicle type, with impressions and clicks reported per campaign. Tell us about your
        campaign and our advertising team will get back to you.
      </p>
      <ContactForm defaultTopic="ADVERTISING" showCompany />
    </InfoPage>
  );
}
