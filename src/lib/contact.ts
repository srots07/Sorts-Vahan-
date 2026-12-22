/** Topics for the public Contact form (stored on ContactMessage.topic). */
export const CONTACT_TOPICS = ["SUPPORT", "DEALER", "ADVERTISING", "DATA_CORRECTION", "OTHER"] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];
/** Topics the public form accepts. ADVERTISING stays above only so older messages show in the inbox. */
export const PUBLIC_CONTACT_TOPICS = ["SUPPORT", "DEALER", "DATA_CORRECTION", "OTHER"] as const;

export const CONTACT_TOPIC_LABELS: Record<ContactTopic, string> = {
  SUPPORT: "Help with my account or an enquiry",
  DEALER: "I'm a dealer / want to partner",
  ADVERTISING: "Advertising enquiry",
  DATA_CORRECTION: "Report wrong price or spec data",
  OTHER: "Something else",
};

export const CONTACT_STATUSES = ["NEW", "IN_PROGRESS", "CLOSED"] as const;
