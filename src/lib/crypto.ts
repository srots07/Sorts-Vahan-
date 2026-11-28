import crypto from "node:crypto";
import { env } from "@/lib/env";

const KEY_RING: Record<string, Buffer> = {
  k1: Buffer.from(env.ENCRYPTION_KEY, "base64"),
};

function getKey(keyId: string): Buffer {
  const k = KEY_RING[keyId];
  if (k && k.length === 32) return k;
  return crypto.createHash("sha256").update(env.AUTH_SECRET).digest();
}

export function encryptSecret(plaintext: string): string {
  const keyId = env.ENCRYPTION_KEY_ID || "k1";
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", getKey(keyId), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${keyId}:${iv.toString("base64")}.${tag.toString("base64")}.${encrypted.toString("base64")}`;
}

export function decryptSecret(payload: string): string {
  let keyId = "k1";
  let body = payload;
  const colonIdx = payload.indexOf(":");
  if (colonIdx > 0) {
    keyId = payload.slice(0, colonIdx);
    body = payload.slice(colonIdx + 1);
  }
  const [ivB64, tagB64, dataB64] = body.split(".");
  if (!ivB64 || !tagB64 || !dataB64) throw new Error("Invalid encrypted payload");
  const decipher = crypto.createDecipheriv("aes-256-gcm", getKey(keyId), Buffer.from(ivB64, "base64"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  const decrypted = Buffer.concat([decipher.update(Buffer.from(dataB64, "base64")), decipher.final()]);
  return decrypted.toString("utf8");
}

export function maskSecret(secret: string): string {
  if (!secret || secret.length <= 4) return "••••";
  return `${"•".repeat(Math.min(12, secret.length - 4))}${secret.slice(-4)}`;
}

export function hashRecoveryCode(code: string): string {
  const normalized = code.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return crypto.createHmac("sha256", env.AUTH_SECRET).update(`rc:${normalized}`).digest("hex");
}

export function generateRecoveryCodes(count = 10): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const raw = crypto.randomBytes(4).toString("hex").toUpperCase();
    codes.push(`${raw.slice(0, 4)}-${raw.slice(4)}`);
  }
  return codes;
}
