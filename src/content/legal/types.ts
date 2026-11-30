export type LegalBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "note"; text: string };

export type LegalSection = {
  id: string;
  title: string;
  body: LegalBlock[];
};

export type LegalDoc = {
  kind: "terms" | "privacy";
  title: string;
  lastUpdated: string;
  effectiveDate: string;
  intro: string;
  sections: LegalSection[];
};

