import { InfoPage } from "@/components/info/InfoPage";
import { ContactForm } from "@/components/info/ContactForm";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <InfoPage title="Contact us">
      <p>Questions about your account, an enquiry you sent, or wrong price or spec data? Send us a message and our team will reply by email.</p>
      <p>
        For a price quote or test drive, use the <strong>Get offers</strong> button on any model page: a partner dealer in your city will reach out directly.
      </p>
      <ContactForm defaultTopic="SUPPORT" />
    </InfoPage>
  );
}
