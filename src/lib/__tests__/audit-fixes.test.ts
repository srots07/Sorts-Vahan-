import { describe, it, expect } from "vitest";
import * as OTPAuth from "otpauth";
import { Prisma } from "@prisma/client";
import { isImageRef, imageRef, linkRef } from "../validation";
import { maskEmail, maskPhone } from "../mask";
import { mergeRecentSearch, MAX_RECENT_SEARCHES } from "../customer-account";
import { checkSecondFactor, buildTotp } from "../totp";
import { encryptSecret, generateRecoveryCodes, hashRecoveryCode } from "../crypto";
import { HttpError, errorResponse } from "../http-error";
import { passwordlessBlocked } from "../email-otp";

describe("image / link references (admin article cover, ad image, brand logo)", () => {
  it("accepts files in public/ and http(s) URLs — the admin forms send /brand/... paths", () => {
    expect(isImageRef("/brand/article-default.svg")).toBe(true);
    expect(isImageRef("/brand/hero-banner.jpg")).toBe(true);
    expect(isImageRef("https://images.unsplash.com/photo.jpg")).toBe(true);
    expect(imageRef.safeParse("/brand/hero-banner.jpg").success).toBe(true);
  });

  it("rejects protocol-relative, javascript: and spaced values", () => {
    expect(isImageRef("//evil.example/x.png")).toBe(false);
    expect(isImageRef("javascript:alert(1)")).toBe(false);
    expect(isImageRef("/brand/my logo.png")).toBe(false);
    expect(imageRef.safeParse("").success).toBe(false);
  });

  it("ad links must be a site path or https", () => {
    expect(linkRef.safeParse("/offers").success).toBe(true);
    expect(linkRef.safeParse("https://brand.example/offer").success).toBe(true);
    expect(linkRef.safeParse("http://brand.example/offer").success).toBe(false);
    expect(linkRef.safeParse("//brand.example").success).toBe(false);
  });
});

describe("PII masking for staff without customer.pii.view", () => {
  it("masks email and phone", () => {
    expect(maskEmail("rahul@example.com")).toBe("r***@example.com");
    expect(maskPhone("9876543210")).toBe("98******10");
    expect(maskPhone("123")).toBe("****");
  });
});

describe("recent searches (Account → Recent searches)", () => {
  it("puts the newest first, removes case-insensitive duplicates and caps the list", () => {
    expect(mergeRecentSearch(["nexon", "creta"], "Creta")).toEqual(["Creta", "nexon"]);
    expect(mergeRecentSearch([], "  tata   punch ")).toEqual(["tata punch"]);
    const long = Array.from({ length: 30 }, (_, i) => `q${i}`);
    expect(mergeRecentSearch(long, "new")).toHaveLength(MAX_RECENT_SEARCHES);
    expect(mergeRecentSearch(["a"], "   ")).toEqual(["a"]);
  });
});

describe("second factor (login, 2FA reset, Super Admin reset)", () => {
  const secret = new OTPAuth.Secret({ size: 20 });
  const codes = generateRecoveryCodes(3);
  const user = { email: "admin@example.com", totpSecretEncrypted: encryptSecret(secret.base32), recoveryCodesHash: codes.map(hashRecoveryCode) };

  it("accepts a current authenticator code", () => {
    const code = buildTotp(user.email, secret).generate();
    expect(checkSecondFactor(user, code)).toEqual({ ok: true, recoveryIndex: null });
  });

  it("accepts a recovery code and says which one to consume", () => {
    expect(checkSecondFactor(user, codes[1])).toEqual({ ok: true, recoveryIndex: 1 });
  });

  it("rejects wrong codes and users without 2FA", () => {
    expect(checkSecondFactor(user, "000000").ok).toBe(false);
    expect(checkSecondFactor(user, "").ok).toBe(false);
    expect(checkSecondFactor({ ...user, totpSecretEncrypted: null }, codes[0]).ok).toBe(false);
  });
});

describe("admin API error responses", () => {
  it("maps auth, missing records, bad input and unknown errors to the right status", async () => {
    expect(errorResponse(new HttpError(403, "Forbidden: nope")).status).toBe(403);
    expect(errorResponse(new Error("Unauthorized: login required")).status).toBe(401);
    expect(errorResponse(new SyntaxError("Unexpected token")).status).toBe(400);
    const missing = new Prisma.PrismaClientKnownRequestError("not found", { code: "P2025", clientVersion: "test" });
    expect(errorResponse(missing).status).toBe(404);
    const unknown = errorResponse(new Error("connection reset by db host 10.0.0.1"));
    expect(unknown.status).toBe(500);
    // Internal details never reach the browser.
    expect(JSON.stringify(await unknown.json())).not.toContain("10.0.0.1");
  });
});

describe("passwordless sign-in (email code, magic link, Google)", () => {
  it("is refused for staff accounts so it can't skip the password + authenticator", () => {
    expect(passwordlessBlocked("SUPER_ADMIN")).toBe(true);
    expect(passwordlessBlocked("CONTENT_MANAGER")).toBe(true);
    expect(passwordlessBlocked("USER")).toBe(false);
  });
});
