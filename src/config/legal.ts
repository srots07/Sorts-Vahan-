/**
 * Single source of truth for Sorts Vahan legal placeholders.
 * Fill these values before production launch; in development, any unfilled
 * `{{...}}` or empty value renders as a `[not set]` chip and shows a banner.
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
