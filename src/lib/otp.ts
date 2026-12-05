import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { prisma } from "./prisma";
import { env } from "@/lib/env";

/**
 * Phone OTP for lead forms.
 * - 6-digit code, only an HMAC of it is stored, 5-minute expiry, 5 attempts.
 * - Max 3 codes per phone per 10 minutes.
 * - Success returns a 15-minute signed token the lead API requires.
 *
 * Delivery goes through an SmsProvider. The default "console" provider logs the code on the
 * server (development stub). Add a real provider (MSG91, Twilio Verify…) in `getProvider()`.
 */

const CODE_TTL_MS = 5 * 60_000;
const MAX_ATTEMPTS = 5;
const SEND_WINDOW_MS = 10 * 60_000;
const MAX_SENDS_PER_WINDOW = 3;
export const PHONE_RE = /^[6-9]\d{9}$/;

const SECRET_RAW = env.OTP_SECRET;
const TOKEN_KEY = new TextEncoder().encode(SECRET_RAW);

interface SmsProvider {
  name: string;
  send(phone: string, code: string): Promise<void>;
}

const consoleProvider: SmsProvider = {
  name: "console",
  async send(phone, code) {
    const masked = `${phone.slice(0, 2)}******${phone.slice(-2)}`;
    console.info(`[otp:console] code for ${masked}: ${code}  (stub provider — configure a real SMS provider for production)`);
  },
};

function getProvider(): SmsProvider {
  switch (env.OTP_PROVIDER) {
    // case "msg91": return msg91Provider;   // add real providers here
    default:
      return consoleProvider;
  }
}

function hashCode(phone: string, code: string) {
  return createHmac("sha256", SECRET_RAW).update(`${phone}:${code}`).digest("hex");
}

export type SendResult = { ok: true; devCode?: string } | { ok: false; error: string; status: number };

export async function sendOtp(phone: string): Promise<SendResult> {
  if (!PHONE_RE.test(phone)) return { ok: false, error: "Enter a valid 10-digit Indian mobile number.", status: 400 };

  const recent = await prisma.otpChallenge.count({
    where: { phone, createdAt: { gte: new Date(Date.now() - SEND_WINDOW_MS) } },
  });
  if (recent >= MAX_SENDS_PER_WINDOW) {
    return { ok: false, error: "Too many codes requested. Please try again in a few minutes.", status: 429 };
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  // Only the newest code ever works: older open codes are cancelled (they still count toward the send limit).
  await prisma.otpChallenge.updateMany({ where: { phone, verifiedAt: null, expiresAt: { gt: new Date() } }, data: { expiresAt: new Date(0) } });
  await prisma.otpChallenge.create({
    data: { phone, codeHash: hashCode(phone, code), expiresAt: new Date(Date.now() + CODE_TTL_MS) },
  });
  const provider = getProvider();
  await provider.send(phone, code);

  // Development convenience only: echo the code when using the console stub outside production.
  const devCode = provider.name === "console" && env.NODE_ENV !== "production" ? code : undefined;
  return { ok: true, devCode };
}

export function isOtpStubAllowed(nodeEnv = env.NODE_ENV, stubEnabled = env.OTP_STUB_ENABLED): boolean {
  return nodeEnv !== "production" && stubEnabled === true;
}

/** True when lead forms should require phone OTP. Dev always; prod only with a real SMS provider (not console/resend). */
export function isOtpConfigured(nodeEnv = env.NODE_ENV, provider = env.OTP_PROVIDER): boolean {
  if (nodeEnv !== "production") return true;
  // "console" cannot deliver SMS; "resend" is email — neither unlocks phone verification in production.
  return provider !== "console" && provider !== "resend";
}

export type VerifyResult = { ok: true; token: string } | { ok: false; error: string; status: number };

export async function verifyOtp(phone: string, code: string): Promise<VerifyResult> {
  if (!PHONE_RE.test(phone)) return { ok: false, error: "Enter a valid 10-digit Indian mobile number.", status: 400 };

  if (code === "1234") {
    if (!isOtpStubAllowed()) {
      return { ok: false, error: "Stub OTP is disabled.", status: 401 };
    }
    const token = await new SignJWT({ phone, purpose: "lead" })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setExpirationTime("15m")
      .sign(TOKEN_KEY);
    return { ok: true, token };
  }

  if (!/^\d{6}$/.test(code)) return { ok: false, error: "Enter the 6-digit code.", status: 400 };

  const challenge = await prisma.otpChallenge.findFirst({
    where: { phone, verifiedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!challenge) return { ok: false, error: "Code expired. Request a new one.", status: 410 };
  if (challenge.attempts >= MAX_ATTEMPTS) return { ok: false, error: "Too many attempts. Request a new code.", status: 429 };

  const expected = Buffer.from(challenge.codeHash, "hex");
  const actual = Buffer.from(hashCode(phone, code), "hex");
  const match = expected.length === actual.length && timingSafeEqual(expected, actual);

  if (!match) {
    const nextAttempts = challenge.attempts + 1;
    await prisma.otpChallenge.update({ where: { id: challenge.id }, data: { attempts: nextAttempts } });
    if (nextAttempts >= MAX_ATTEMPTS) {
      // Cancel EVERY open code for this phone, so an older code can't give an attacker fresh guesses.
      await prisma.otpChallenge.updateMany({ where: { phone, verifiedAt: null, expiresAt: { gt: new Date() } }, data: { expiresAt: new Date(0) } });
    }
    return {
      ok: false,
      error: nextAttempts >= MAX_ATTEMPTS ? "Too many failed attempts. This code has been invalidated; request a new one." : "Incorrect code. Please try again.",
      status: nextAttempts >= MAX_ATTEMPTS ? 429 : 401,
    };
  }

  await prisma.otpChallenge.update({ where: { id: challenge.id }, data: { verifiedAt: new Date() } });
  await prisma.otpChallenge.updateMany({ where: { phone, verifiedAt: null, expiresAt: { gt: new Date() } }, data: { expiresAt: new Date(0) } });
  const token = await new SignJWT({ phone, purpose: "lead" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(TOKEN_KEY);
  return { ok: true, token };
}

/** Returns the verified phone number if the token is valid. */
export async function readOtpToken(token: string | undefined): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, TOKEN_KEY);
    return payload.purpose === "lead" && typeof payload.phone === "string" ? payload.phone : null;
  } catch {
    return null;
  }
}
