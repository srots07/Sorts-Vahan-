import { LEGAL_CONFIG, interpolateLegalText } from "@/config/legal";
import type { LegalDoc } from "./types";

const rawPrivacy: LegalDoc = {
  kind: "privacy",
  title: "Privacy policy",
  lastUpdated: "2026-12-20",
  effectiveDate: LEGAL_CONFIG.EFFECTIVE_DATE,
  intro: interpolateLegalText(
    'This Privacy policy explains how {{LEGAL_ENTITY}} ("Sorts Vahan", "we", "us") collects, uses, shares and protects your personal data when you use the Sorts Vahan website and any apps or services we offer under the Sorts Vahan name (the "Platform"), and the rights you have. We handle personal data in line with the Digital Personal Data Protection Act, 2023, the rules made under it, and the Information Technology Act, 2000. Under that law, we are the "Data Fiduciary" for the personal data described here.',
  ),
  sections: [
    {
      id: "summary",
      title: "Summary",
      body: [
        {
          type: "note",
          text: interpolateLegalText(
            "You can browse Sorts Vahan without an account. We collect your contact details only when you sign up or ask to be contacted. We share your details with a dealer or manufacturer only when you ask us to (for example, when you request a quote or test drive). We do not sell your personal data. You can access, correct or delete your data, and withdraw consent, at any time by writing to {{PRIVACY_EMAIL}}.",
          ),
        },
      ],
    },
    {
      id: "data-we-collect",
      title: "Data we collect",
      body: [
        { type: "p", text: "**Data you give us**" },
        {
          type: "ul",
          items: [
            "Account details: name, email address, mobile number, and password (stored only in hashed form) or details from a sign-in provider you choose, such as Google.",
            "Enquiries and leads: name, mobile number, email, city, the vehicle you are interested in, and any message, when you request a price quote, callback, test drive or dealer contact.",
            "Content you post: reviews, ratings, comments, questions and photos, and the name shown with them.",
            "Messages you send us: support requests, feedback, advertising enquiries, job applications.",
            "Preferences: saved vehicles, comparisons, alerts, language and theme settings.",
          ],
        },
        { type: "p", text: "**Data collected automatically**" },
        {
          type: "ul",
          items: [
            "Location: the city you select, or an approximate city derived from your IP address, used to show city-wise on-road prices and nearby dealers. We do not collect your precise GPS location unless you give your browser or device permission, and only for the feature that asks for it.",
            "Device and usage data: IP address, browser and device type, operating system, pages viewed, searches, vehicles compared, referring page, and the date and time of your visits.",
            "Cookies and similar technologies (see section 7).",
          ],
        },
        { type: "p", text: "**Data from others**" },
        {
          type: "ul",
          items: [
            "If you sign in with a third-party provider, we receive your basic profile (name, email, profile picture) as permitted by your settings there.",
            "Analytics and advertising partners may give us aggregated or pseudonymous information about how the Platform is used.",
          ],
        },
      ],
    },
    {
      id: "how-we-use",
      title: "How we use your data",
      body: [
        {
          type: "ul",
          items: [
            "To run the Platform: show vehicle information, city-wise prices, comparisons and search results; remember your city, language and theme.",
            "To create and manage your account and let you post reviews and comments.",
            "To pass your enquiry to the dealer or manufacturer you asked to be contacted by.",
            "To respond to your messages and provide support.",
            "To send you updates you asked for, such as price alerts, launch alerts or newsletters. You can unsubscribe at any time.",
            "To understand how the Platform is used and improve it.",
            "To show advertisements, including advertisements based on your city or the vehicles you have viewed, where permitted (see section 7).",
            "To keep the Platform secure, prevent fraud, spam and abuse, and moderate content.",
            "To meet legal obligations and respond to lawful requests from authorities.",
          ],
        },
        {
          type: "p",
          text: "We process your personal data on the basis of your consent, which you give when you sign up, submit a form or accept optional cookies, or for other legitimate uses allowed by law, such as complying with legal obligations. You can withdraw consent at any time (see section 9). Withdrawal does not affect processing already done, but some features may stop working.",
        },
      ],
    },
    {
      id: "sharing",
      title: "Who we share data with",
      body: [
        {
          type: "p",
          text: "We do not sell your personal data. We share it only as follows:",
        },
        {
          type: "ul",
          items: [
            "**Dealers and manufacturers** — only when you submit an enquiry, quote, test-drive or callback request, and only the details in that request, so they can contact you about it. Once they receive your details, their own privacy policy also applies to how they use them.",
            "**Service providers** (Data Processors) who help us run the Platform — for example hosting, cloud storage, email and SMS delivery, analytics, customer support and security. They may use your data only to provide their services to us and must protect it.",
            "**Advertising partners** — pseudonymous identifiers and usage data through cookies, only if you allow advertising cookies.",
            "**Authorities** — when required by law, court order or a lawful request from a government agency, or to protect the rights, safety or property of Sorts Vahan, our users or the public.",
            "**Business transfers** — if Sorts Vahan is involved in a merger, acquisition or sale of assets, your data may be transferred as part of it, subject to this policy.",
          ],
        },
        {
          type: "p",
          text: "Reviews and comments you post, together with your display name, are public.",
        },
      ],
    },
    {
      id: "storage-location",
      title: "Where your data is stored",
      body: [
        {
          type: "p",
          text: "Your data is stored on servers operated by us or our service providers, which may be located in India or abroad. Where data is transferred outside India, we do so only as permitted under Indian law and require the recipient to protect it.",
        },
      ],
    },
    {
      id: "retention",
      title: "How long we keep your data",
      body: [
        {
          type: "ul",
          items: [
            "Account data: for as long as your account is active. If you delete your account, we delete or anonymise your personal data within 30 days, except what we must keep by law.",
            "Enquiry and lead records: up to 12 months after the enquiry, unless you ask us to delete them sooner.",
            "Logs and security records: for as long as required by law, which is at least one year for certain logs.",
            "Public reviews: until you delete them or close your account; we may keep an anonymised version.",
          ],
        },
        {
          type: "p",
          text: "When we no longer need personal data for the purpose it was collected for, we delete or anonymise it.",
        },
      ],
    },
    {
      id: "cookies",
      title: "Cookies and similar technologies",
      body: [
        {
          type: "p",
          text: "We use cookies and similar technologies (such as local storage and pixels) for:",
        },
        {
          type: "ul",
          items: [
            "**Essential** — keeping you logged in, remembering your city, language and theme, and security. These cannot be turned off.",
            "**Analytics** — understanding how visitors use the Platform so we can improve it.",
            "**Advertising** — showing ads that are more relevant to you and measuring how they perform.",
          ],
        },
        {
          type: "p",
          text: "**Google advertising.** Third-party vendors, including Google, use cookies to serve ads based on your earlier visits to this and other websites. Google's advertising cookies let it and its partners show you ads based on those visits. You can turn off personalised advertising in Google Ads Settings (https://adssettings.google.com) or at https://www.aboutads.info, and you can read how Google uses data from sites that use its services at https://policies.google.com/technologies/partner-sites. Until you allow advertising cookies, we ask Google for non-personalised ads and do not allow advertising storage.",
        },
        {
          type: "p",
          text: 'Analytics and advertising cookies are used only with your consent. You can change your choice at any time from "Cookie settings" in the footer, and you can also block or delete cookies in your browser settings.',
        },
      ],
    },
    {
      id: "security",
      title: "How we protect your data",
      body: [
        {
          type: "p",
          text: "We use reasonable security measures appropriate to the data we hold, including encryption of data in transit (HTTPS), hashed passwords, access controls that limit who can see personal data, and monitoring for unauthorised access. No system is completely secure. If a personal data breach occurs that affects you, we will inform you and the Data Protection Board of India as required by law.",
        },
      ],
    },
    {
      id: "your-rights",
      title: "Your rights",
      body: [
        {
          type: "p",
          text: "Subject to applicable law, you have the right to:",
        },
        {
          type: "ul",
          items: [
            "Get a summary of the personal data we hold about you and how we use it, and the identity of those we have shared it with.",
            "Correct, complete or update inaccurate or incomplete personal data.",
            "Ask us to erase your personal data, unless we need to keep it by law.",
            "Withdraw consent at any time, as easily as you gave it.",
            "Nominate another person to exercise your rights if you die or become incapable.",
            "Have your grievances addressed by us (see section 12).",
          ],
        },
        {
          type: "p",
          text: interpolateLegalText(
            "You can update most account details yourself on the Platform. For other requests, write to {{PRIVACY_EMAIL}} from the email linked to your account. We may need to verify your identity before acting on a request. We will respond within the time required by law.",
          ),
        },
      ],
    },
    {
      id: "children",
      title: "Children",
      body: [
        {
          type: "p",
          text: interpolateLegalText(
            "The Platform is not directed at children. We do not knowingly create accounts for, or collect personal data from, anyone under 18 without verifiable consent from a parent or legal guardian, and we do not carry out tracking, behavioural monitoring or targeted advertising directed at children. If you believe a child has given us personal data, contact {{PRIVACY_EMAIL}} and we will delete it.",
          ),
        },
      ],
    },
    {
      id: "changes",
      title: "Changes to this policy",
      body: [
        {
          type: "p",
          text: 'We may update this Privacy policy from time to time. We will change the "Last updated" date above and, for significant changes, notify you on the Platform or by email if you have an account.',
        },
      ],
    },
    {
      id: "contact",
      title: "Contact and grievances",
      body: [
        {
          type: "p",
          text: "For questions or requests about your personal data, contact:",
        },
        {
          type: "ul",
          items: [
            interpolateLegalText("Privacy requests: {{PRIVACY_EMAIL}}"),
            interpolateLegalText("Grievance Officer: {{GRIEVANCE_OFFICER_NAME}}, {{GRIEVANCE_EMAIL}}"),
            interpolateLegalText("Address: {{LEGAL_ENTITY}}, {{REGISTERED_ADDRESS}}"),
          ],
        },
        {
          type: "p",
          text: "We will acknowledge your grievance promptly and resolve it within the time required by law. If you are not satisfied with our response, you may file a complaint with the Data Protection Board of India.",
        },
      ],
    },
  ],
};

export const PRIVACY_DOC: LegalDoc = rawPrivacy;

