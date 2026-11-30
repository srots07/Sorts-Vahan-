import * as OTPAuth from "otpauth";
import { decryptSecret, hashRecoveryCode } from "@/lib/crypto";

export function buildTotp(label: string, secret: OTPAuth.Secret | string) {
  return new OTPAuth.TOTP({
    issuer: "Sorts Vahan",
    label,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: typeof secret === "string" ? OTPAuth.Secret.fromBase32(secret) : secret,
  });
}

export type SecondFactorResult = { ok: false } | { ok: true; recoveryIndex: number | null };

/**
 * Checks a 6-digit authenticator code, or one of the user's one-time recovery codes.
 * `recoveryIndex` tells the caller which recovery code to consume (null = a TOTP code matched).
 */
export function checkSecondFactor(
  user: { email: string; totpSecretEncrypted: string | null; recoveryCodesHash: string[] },
  rawCode: string,
): SecondFactorResult {
  const code = rawCode.trim();
  if (!code || !user.totpSecretEncrypted) return { ok: false };
  if (/^\d{6}$/.test(code)) {
    const totp = buildTotp(user.email, decryptSecret(user.totpSecretEncrypted));
    if (totp.validate({ token: code, window: 1 }) !== null) return { ok: true, recoveryIndex: null };
  }
  const idx = user.recoveryCodesHash.indexOf(hashRecoveryCode(code));
  return idx === -1 ? { ok: false } : { ok: true, recoveryIndex: idx };
}
