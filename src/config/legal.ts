/**
 * Single source of truth for Sorts Vahan legal details.
 * TODO(owner): the entity, address, officer and jurisdiction below are neutral stand-ins so the legal pages
 * load. Replace them with the registered details; the email is the one already shown on /contact.
 * An empty value or `{{...}}` makes /privacy and /terms fail in production.
 */
export const LEGAL_CONFIG = {
  LEGAL_ENTITY: "the Sorts Vahan team",
  REGISTERED_ADDRESS: "postal address available on request by email",
  SUPPORT_EMAIL: "srotsadmin@gmail.com",
  PRIVACY_EMAIL: "srotsadmin@gmail.com",
  GRIEVANCE_OFFICER_NAME: "Sorts Vahan support team",
  GRIEVANCE_EMAIL: "srotsadmin@gmail.com",
  JURISDICTION_CITY: "the competent location in India",
  EFFECTIVE_DATE: "2026-12-21",
} as const;

export type LegalPlaceholderKey = keyof typeof LEGAL_CONFIG;

export function getUnfilledLegalKeys(): LegalPlaceholderKey[] {
  return (Object.keys(LEGAL_CONFIG) as LegalPlaceholderKey[]).filter((k) => {
    const val = LEGAL_CONFIG[k];
    return !val.trim() || val.includes("{{");
  });
}

export function hasUnfilledLegalPlaceholders(): boolean {
  return getUnfilledLegalKeys().length > 0;
}

/**
 * Throws in production builds if any legal placeholder is still empty or `{{...}}`.
 */
export function assertLegalConfigForProduction(): void {
  if (process.env.NODE_ENV === "production" && process.env.SKIP_ENV_VALIDATION !== "1") {
    const missing = getUnfilledLegalKeys();
    if (missing.length > 0) {
      throw new Error(`Missing production legal config values in src/config/legal.ts: ${missing.join(", ")}`);
    }
  }
}

export function interpolateLegalText(input: string): string {
  let out = input;
  for (const [key, value] of Object.entries(LEGAL_CONFIG)) {
    out = out.replaceAll(`{{${key}}}`, value.trim() ? value : `{{${key}}}`);
  }
  return out;
}
