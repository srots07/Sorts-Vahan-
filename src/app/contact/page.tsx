import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { InfoPage } from "@/components/info/InfoPage";
import { ContactForm } from "@/components/info/ContactForm";

export const metadata: Metadata = pageMeta({
  title: "Contact Us — Support & Enquiries",
  description: "Contact Sorts Vahan for account support, dealer partnerships, general enquiries or reporting incorrect vehicle price and specification data.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <InfoPage title="Contact us">
      <p>
        Questions about your account, an enquiry you sent, partnerships, or wrong price or spec data? Send us a message below or email us directly at{" "}
        <a href="mailto:srotsadmin@gmail.com" className="text-accent font-semibold hover:underline">
          srotsadmin@gmail.com
        </a>
        .
      </p>
      <p>
        For a price quote or test drive, use the <strong>Get offers</strong> button on any model page: a partner dealer in your city will reach out directly.
      </p>
      <ContactForm defaultTopic="SUPPORT" />
    </InfoPage>
  );
}
