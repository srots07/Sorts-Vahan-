/**
 * Single source of truth for Sorts Vahan legal placeholders.
 * Fill these values before production launch; in development, any unfilled
 * `{{...}}` or empty value triggers a warning banner on /terms and /privacy.
 */
export const LEGAL_CONFIG = {
  LEGAL_ENTITY: "{{LEGAL_ENTITY}}",
  REGISTERED_ADDRESS: "{{REGISTERED_ADDRESS}}",
  SUPPORT_EMAIL: "{{SUPPORT_EMAIL}}",
  PRIVACY_EMAIL: "{{PRIVACY_EMAIL}}",
  GRIEVANCE_OFFICER_NAME: "{{GRIEVANCE_OFFICER_NAME}}",
  GRIEVANCE_EMAIL: "{{GRIEVANCE_EMAIL}}",
  JURISDICTION_CITY: "{{JURISDICTION_CITY}}",
  EFFECTIVE_DATE: "{{EFFECTIVE_DATE}}",
} as const;

export type LegalPlaceholderKey = keyof typeof LEGAL_CONFIG;

export function hasUnfilledLegalPlaceholders(): boolean {
  return Object.values(LEGAL_CONFIG).some((val) => !val.trim() || val.includes("{{"));
}

export function interpolateLegalText(input: string): string {
  let out = input;
  for (const [key, value] of Object.entries(LEGAL_CONFIG)) {
    out = out.replaceAll(`{{${key}}}`, value);
  }
  return out;
}

