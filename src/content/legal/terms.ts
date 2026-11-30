import { LEGAL_CONFIG, interpolateLegalText } from "@/config/legal";
import type { LegalDoc } from "./types";

const rawTerms: LegalDoc = {
  kind: "terms",
  title: "Terms of use",
  lastUpdated: "2026-11-30",
  effectiveDate: LEGAL_CONFIG.EFFECTIVE_DATE,
  intro: interpolateLegalText(
    'Welcome to Sorts Vahan. These Terms of use ("Terms") govern your access to and use of the Sorts Vahan website, and any apps or services we offer under the Sorts Vahan name (together, the "Platform"). The Platform is operated by {{LEGAL_ENTITY}} ("Sorts Vahan", "we", "us", "our"). By accessing or using the Platform you agree to these Terms and to our Privacy policy. If you do not agree, please do not use the Platform.',
  ),
  sections: [
    {
      id: "who-we-are",
      title: "Who we are",
      body: [
        {
          type: "p",
          text: "Sorts Vahan is an online automotive information platform that helps you research new cars, bikes, scooters and electric vehicles. We publish specifications, city-wise on-road price estimates, photo galleries, comparisons, upcoming-vehicle information, reviews and news.",
        },
        {
          type: "p",
          text: interpolateLegalText(
            "Our registered address is {{REGISTERED_ADDRESS}}. You can reach us at {{SUPPORT_EMAIL}}.",
          ),
        },
        {
          type: "note",
          text: "Sorts Vahan is an information platform. We do not manufacture, sell, finance or insure vehicles, and we are not a dealer or an agent of any manufacturer or dealer unless we clearly say so on a specific page.",
        },
      ],
    },
    {
      id: "accounts",
      title: "Eligibility and accounts",
      body: [
        {
          type: "p",
          text: "You must be at least 18 years old to create an account. If you are under 18, you may browse the Platform only under the supervision of a parent or legal guardian.",
        },
        {
          type: "p",
          text: "You can browse most of the Platform without logging in. Some features (such as saving vehicles, posting reviews or comments, or managing alerts) need an account.",
        },
        {
          type: "ul",
          items: [
            "Give accurate information when you sign up and keep it up to date.",
            "Keep your login details confidential. You are responsible for activity on your account.",
            interpolateLegalText(
              "Tell us immediately at {{SUPPORT_EMAIL}} if you suspect unauthorised use of your account.",
            ),
            "One person, one account. Do not create accounts on someone else's behalf without their permission, or using automated means.",
          ],
        },
        {
          type: "p",
          text: "We may suspend or close an account that breaks these Terms, is used fraudulently, or has been inactive for a long period. Where reasonable, we will tell you first.",
        },
      ],
    },
    {
      id: "vehicle-information",
      title: "Vehicle information, prices and reviews",
      body: [
        {
          type: "p",
          text: "We work to keep vehicle details accurate and current, but information comes from manufacturers, dealers, public sources and our own research, and it changes often.",
        },
        {
          type: "ul",
          items: [
            "**Prices are indicative.** Ex-showroom and on-road prices are estimates for the selected city and can differ from the final price a dealer quotes. On-road estimates may include registration, road tax, insurance and other charges that vary by state, city, variant, buyer category and date. Always confirm the final price, offers and charges with an authorised dealer before you buy.",
            "**Specifications and features** may vary by variant, market and production date, and manufacturers may change them without notice.",
            "**Mileage, range and performance figures** are usually manufacturer-claimed or test figures. Real-world results depend on driving conditions, load, maintenance and other factors.",
            "**Images** may show optional accessories or features not included in every variant.",
            "**Upcoming vehicles**: launch dates, prices and specifications for upcoming vehicles are expected or estimated and may change or never happen.",
            "**Expert reviews and opinions** reflect the views of our editorial team at the time of writing and are not a guarantee of a vehicle's quality or suitability for you.",
          ],
        },
        {
          type: "note",
          text: "Do not rely only on the Platform for a purchase decision. Inspect and test-ride or test-drive the vehicle, and confirm details with the manufacturer or an authorised dealer.",
        },
      ],
    },
    {
      id: "third-parties",
      title: "Third-party dealers, advertisers and links",
      body: [
        {
          type: "p",
          text: "The Platform may show advertisements, sponsored listings and links to manufacturer, dealer and other third-party websites. Sponsored content is labelled as such.",
        },
        {
          type: "p",
          text: "If you submit an enquiry, request a callback, book a test drive or ask for a price quote, we will share the details you provide with the relevant manufacturer or dealer so they can contact you, as explained in our Privacy policy. Any purchase, booking, payment, finance or insurance arrangement is solely between you and that third party. We are not a party to it and are not responsible for their products, services, prices, offers, delivery or conduct.",
        },
        {
          type: "p",
          text: "We are not responsible for the content, availability or privacy practices of third-party websites. Using them is at your own risk and under their terms.",
        },
      ],
    },
    {
      id: "user-content",
      title: "Content you post",
      body: [
        {
          type: "p",
          text: 'Where the Platform lets you post reviews, ratings, comments, questions, photos or other content ("User Content"):',
        },
        {
          type: "ul",
          items: [
            "You must own the User Content or have the right to post it.",
            "Reviews must be based on your genuine experience. Do not post reviews you were paid or rewarded for without disclosing it, and do not post fake reviews for or against any brand, dealer or vehicle.",
            "You keep ownership of your User Content. By posting it, you give Sorts Vahan a non-exclusive, worldwide, royalty-free, transferable licence to host, store, reproduce, display, adapt (for example, resize or translate), and publish it on the Platform and in our marketing about the Platform, for as long as it stays on the Platform and for a reasonable period afterwards in backups and archives.",
            "We may review, moderate, edit for length or formatting, refuse or remove User Content at our discretion, including content that breaks these Terms or the law.",
          ],
        },
        {
          type: "p",
          text: "You are responsible for your User Content. Sorts Vahan is an intermediary for User Content under the Information Technology Act, 2000 and the rules made under it.",
        },
      ],
    },
    {
      id: "acceptable-use",
      title: "Acceptable use",
      body: [
        {
          type: "p",
          text: "When using the Platform you must not:",
        },
        {
          type: "ul",
          items: [
            "Post or share content that is unlawful, defamatory, obscene, harassing, hateful, misleading, or that infringes anyone's intellectual property or privacy.",
            "Impersonate any person or business, or misrepresent your connection with them.",
            "Scrape, crawl, copy or harvest data from the Platform (including prices, specifications and images) by automated means, or use the Platform's data to build a competing service, without our written permission.",
            "Interfere with or disrupt the Platform, its servers or networks, or try to bypass any security or access controls.",
            "Upload viruses or any other malicious code.",
            "Use the Platform to send spam or unsolicited advertising.",
            "Use the Platform for any purpose that breaks applicable law.",
          ],
        },
        {
          type: "p",
          text: "We may suspend or block access for anyone who breaks these rules and may report unlawful activity to the authorities.",
        },
      ],
    },
    {
      id: "intellectual-property",
      title: "Intellectual property",
      body: [
        {
          type: "p",
          text: "The Platform and its content — including text, reviews, articles, photographs, videos, graphics, logos, the Sorts Vahan name and logo, design, and software — are owned by or licensed to Sorts Vahan and are protected by Indian and international intellectual property laws.",
        },
        {
          type: "p",
          text: "You may view and use the Platform for your personal, non-commercial use. You may share links to our pages. You may not copy, reproduce, republish, distribute or create derivative works from our content without our prior written permission.",
        },
        {
          type: "p",
          text: "Vehicle brand names, model names and logos belong to their respective owners and are used only to identify their products. Their use does not imply endorsement. See our Credits & licences page for third-party assets used on the Platform.",
        },
      ],
    },
    {
      id: "complaints",
      title: "Reporting infringement and complaints",
      body: [
        {
          type: "p",
          text: "If you believe content on the Platform infringes your rights or is otherwise unlawful, write to our Grievance Officer (details in section 14) with: your name and contact details; a link to the content; a description of the issue; and, for intellectual property claims, proof of your ownership. We will acknowledge your complaint within 24 hours and aim to resolve it within 15 days, or within any shorter period required by law.",
        },
      ],
    },
    {
      id: "advertising",
      title: "Advertising with us",
      body: [
        {
          type: "p",
          text: "Advertisers and partners who advertise on the Platform do so under a separate written agreement with us. Those terms apply in addition to these Terms. Advertisers are responsible for making sure their advertisements are lawful, accurate and not misleading.",
        },
      ],
    },
    {
      id: "disclaimers",
      title: "Disclaimers",
      body: [
        {
          type: "p",
          text: 'The Platform is provided on an "as is" and "as available" basis. To the extent permitted by law, we do not make any warranty that the Platform or its content will be accurate, complete, current, uninterrupted, secure or error-free, or that it will meet your needs.',
        },
        {
          type: "p",
          text: "Nothing on the Platform is financial, legal, insurance or professional advice.",
        },
      ],
    },
    {
      id: "liability",
      title: "Limitation of liability",
      body: [
        {
          type: "p",
          text: "To the extent permitted by law, Sorts Vahan and its owners, employees and partners will not be liable for any indirect, incidental, special or consequential loss, or for any loss of profits, data or goodwill, arising from your use of the Platform, from your reliance on information on it, or from any dealing with a third party you found through it.",
        },
        {
          type: "p",
          text: "To the extent permitted by law, our total liability to you for any claim relating to the Platform will not exceed INR 1,000 or the amount you paid us (if any) in the 12 months before the claim, whichever is higher.",
        },
        {
          type: "p",
          text: "Nothing in these Terms limits any liability that cannot be limited under applicable law, including your rights as a consumer under the Consumer Protection Act, 2019.",
        },
      ],
    },
    {
      id: "indemnity",
      title: "Indemnity",
      body: [
        {
          type: "p",
          text: "You agree to compensate Sorts Vahan for any claims, losses or costs (including reasonable legal fees) arising from your breach of these Terms, your User Content, or your misuse of the Platform.",
        },
      ],
    },
    {
      id: "changes",
      title: "Changes, suspension and termination",
      body: [
        {
          type: "p",
          text: "We may change, suspend or discontinue any part of the Platform at any time.",
        },
        {
          type: "p",
          text: 'We may update these Terms from time to time. We will change the "Last updated" date above and, for significant changes, we will give notice on the Platform or by email if you have an account. If you keep using the Platform after changes take effect, you accept the updated Terms.',
        },
        {
          type: "p",
          text: "You may stop using the Platform and ask us to delete your account at any time (see our Privacy policy).",
        },
      ],
    },
    {
      id: "grievance-officer",
      title: "Grievance Officer",
      body: [
        {
          type: "p",
          text: "In accordance with the Information Technology Act, 2000 and the rules made under it, our Grievance Officer is:",
        },
        {
          type: "ul",
          items: [
            interpolateLegalText("Name: {{GRIEVANCE_OFFICER_NAME}}"),
            interpolateLegalText("Email: {{GRIEVANCE_EMAIL}}"),
            interpolateLegalText("Address: {{REGISTERED_ADDRESS}}"),
          ],
        },
      ],
    },
    {
      id: "governing-law",
      title: "Governing law and disputes",
      body: [
        {
          type: "p",
          text: interpolateLegalText(
            "These Terms are governed by the laws of India. Subject to any rights you have under consumer protection law, the courts at {{JURISDICTION_CITY}} have exclusive jurisdiction over any dispute arising from these Terms or the Platform. Before going to court, please contact us at {{SUPPORT_EMAIL}} so we can try to resolve the issue informally.",
          ),
        },
      ],
    },
    {
      id: "general",
      title: "General",
      body: [
        {
          type: "p",
          text: "If any part of these Terms is found unenforceable, the rest stays in effect. If we do not enforce a right, we have not waived it. These Terms, together with our Privacy policy and any page-specific terms, are the entire agreement between you and us about the Platform. You may not transfer your rights under these Terms; we may transfer ours as part of a reorganisation or sale of the business.",
        },
      ],
    },
  ],
};

export const TERMS_DOC: LegalDoc = rawTerms;

