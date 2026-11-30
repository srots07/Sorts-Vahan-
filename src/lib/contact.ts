/** Topics for the public Contact / Advertise forms (stored on ContactMessage.topic). */
export const CONTACT_TOPICS = ["SUPPORT", "DEALER", "ADVERTISING", "DATA_CORRECTION", "OTHER"] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];

export const CONTACT_TOPIC_LABELS: Record<ContactTopic, string> = {
  SUPPORT: "Help with my account or an enquiry",
  DEALER: "I'm a dealer / want to partner",
  ADVERTISING: "Advertise on Sorts Vahan",
  DATA_CORRECTION: "Report wrong price or spec data",
  OTHER: "Something else",
};

export const CONTACT_STATUSES = ["NEW", "IN_PROGRESS", "CLOSED"] as const;
