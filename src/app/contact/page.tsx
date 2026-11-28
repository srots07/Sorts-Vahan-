import { InfoPage } from "@/components/info/InfoPage";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <InfoPage title="Contact us">
      <p>Contact details for support, dealers and partnerships will be published here shortly.</p>
      <p>To get a price quote or test drive, use the <strong>Get offers</strong> button on any model page and a partner dealer will reach out.</p>
    </InfoPage>
  );
}
