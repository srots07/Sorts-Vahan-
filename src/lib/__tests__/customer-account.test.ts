import { describe, it, expect } from "vitest";
import {
  assertCustomerOwnership,
  computeDeletionSchedule,
  MAX_AVATAR_BYTES,
  normalizeNotificationPrefs,
  validateAvatarFile,
} from "../customer-account";

describe("Customer Part 2: account authorization, notifications, avatar & DPDP", () => {
  it("enforces strict customer ownership (user A cannot read or modify user B records)", () => {
    expect(assertCustomerOwnership("user_a", "user_a")).toBe(true);
    expect(assertCustomerOwnership("user_a", "user_b")).toBe(false);
    expect(assertCustomerOwnership("user_a", null)).toBe(false);
    expect(assertCustomerOwnership(null, "user_a")).toBe(false);
  });

  it("keeps transactional notifications always on and optional alerts opt-in (false by default)", () => {
    expect(normalizeNotificationPrefs(null)).toEqual({
      transactional: true,
      priceAlerts: false,
      newsletter: false,
    });
    expect(
      normalizeNotificationPrefs({ transactional: false, priceAlerts: true, newsletter: false }),
    ).toEqual({
      transactional: true,
      priceAlerts: true,
      newsletter: false,
    });
  });

  it("validates avatar file MIME types and 2 MB size cap", () => {
    expect(validateAvatarFile({ size: 512_000, type: "image/webp" })).toEqual({ ok: true });
    expect(validateAvatarFile({ size: MAX_AVATAR_BYTES + 1, type: "image/png" }).ok).toBe(false);
    expect(validateAvatarFile({ size: 0, type: "image/png" }).ok).toBe(false);
    expect(validateAvatarFile({ size: 100_000, type: "application/pdf" }).ok).toBe(false);
  });

  it("schedules DPDP account deletion exactly 30 days in the future", () => {
    const base = new Date("2026-11-01T00:00:00.000Z");
    const scheduled = computeDeletionSchedule(base);
    expect(scheduled.toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });
});

