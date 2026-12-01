import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

import { isTwoFaValid, TWO_FA_MAX_AGE_MS, type SessionPayload } from "../auth";
import { AUDIT_ENTITY_TYPES, auditEntityType } from "../audit";
import { UPLOAD_TYPES, contentPathFor, isContentPath, isStagingPath, newStagingPath, resolveUploadType } from "../storage";

const admin = (extra: Partial<SessionPayload>): SessionPayload => ({ userId: "u", email: "a@x.in", name: "A", role: "SUPER_ADMIN", ...extra });

describe("admin 2FA freshness", () => {
  it("is valid only within 12 hours of the code check", () => {
    expect(isTwoFaValid(admin({ twoFaVerified: true, twoFaVerifiedAt: Date.now() }))).toBe(true);
    expect(isTwoFaValid(admin({ twoFaVerified: true, twoFaVerifiedAt: Date.now() - TWO_FA_MAX_AGE_MS - 1 }))).toBe(false);
  });

  it("treats sessions without a check time as expired (must re-confirm)", () => {
    expect(isTwoFaValid(admin({ twoFaVerified: true }))).toBe(false);
    expect(isTwoFaValid(admin({ twoFaVerified: false, twoFaVerifiedAt: Date.now() }))).toBe(false);
    expect(isTwoFaValid(null)).toBe(false);
  });
});

describe("upload type resolution", () => {
  it("uses the declared type when it is a standard one", () => {
    expect(resolveUploadType("image/png", "x.jpg")).toBe("image/png");
    expect(resolveUploadType("VIDEO/MP4", "clip")).toBe("video/mp4");
  });

  it("maps aliases and falls back to the file name when the browser sends nothing useful", () => {
    expect(resolveUploadType("image/jpg", "a")).toBe("image/jpeg");
    expect(resolveUploadType("video/x-m4v", "a")).toBe("video/mp4");
    expect(resolveUploadType("", "photo.AVIF")).toBe("image/avif");
    expect(resolveUploadType("application/octet-stream", "clip.m4v")).toBe("video/mp4");
  });

  it("refuses what is neither a known type nor a known extension", () => {
    expect(resolveUploadType("text/html", "page.html")).toBeNull();
    expect(resolveUploadType("", "noext")).toBeNull();
  });

  it("always resolves to a type the bucket accepts", () => {
    for (const [t, n] of [["", "a.jpeg"], ["image/pjpeg", "a"], ["", "a.qt"], ["", "a.webm"]]) {
      expect(UPLOAD_TYPES[resolveUploadType(t, n)!]).toBeDefined();
    }
  });
});

describe("staging upload paths", () => {
  it("issues staging paths the server accepts back, and maps them into content/", () => {
    const p = newStagingPath("My Car (front).PNG");
    expect(isStagingPath(p)).toBe(true);
    const c = contentPathFor(p, ".jpg");
    expect(c.startsWith("content/")).toBe(true);
    expect(isContentPath(c)).toBe(true);
  });

  it("rejects anything else", () => {
    expect(isStagingPath("staging/../content/x")).toBe(false);
    expect(isStagingPath("content/123e4567-e89b-12d3-a456-426614174000-x")).toBe(false);
    expect(isStagingPath("staging/123e4567-e89b-12d3-a456-426614174000-x.html")).toBe(false);
    expect(isStagingPath(undefined)).toBe(false);
  });
});

describe("audit log entity groups", () => {
  it("matches exact names, not substrings", () => {
    expect(auditEntityType("Model")).toBe("vehicle");
    expect(auditEntityType("PricingRule")).toBe("pricing");
    expect(auditEntityType("AdminSession")).toBe("user");
    expect(auditEntityType("Lead")).toBe("dealer");
    expect(auditEntityType("Ad")).toBe("ad");
    expect(auditEntityType("SomethingNew")).toBe("somethingnew");
  });

  it("lists every name in one group only", () => {
    const all = Object.values(AUDIT_ENTITY_TYPES).flat();
    expect(new Set(all).size).toBe(all.length);
  });
});
