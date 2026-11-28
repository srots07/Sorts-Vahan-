import { describe, it, expect, vi } from "vitest";
import * as OTPAuth from "otpauth";
import { encryptSecret, decryptSecret, maskSecret, generateRecoveryCodes, hashRecoveryCode } from "../crypto";
import { ROLE_PERMISSION_DEFAULTS, MASTER_PERMISSIONS, getUserPermissions } from "../rbac";
import { isOtpStubAllowed } from "../otp";
import { prisma } from "../prisma";

describe("AES-GCM Key-Versioned Secret Encryption", () => {
  it("encrypts with k1: prefix and decrypts TOTP/API secrets cleanly", () => {
    const raw = "JBSWY3DPEHPK3PXP1234";
    const enc = encryptSecret(raw);
    expect(enc.startsWith("k1:")).toBe(true);
    expect(enc).not.toContain(raw);
    expect(decryptSecret(enc)).toBe(raw);
    expect(maskSecret(raw)).toMatch(/••••1234$/);
  });

  it("generates 10 unique recovery codes and hashes deterministically", () => {
    const codes = generateRecoveryCodes(10);
    expect(codes).toHaveLength(10);
    expect(new Set(codes).size).toBe(10);
    expect(hashRecoveryCode(codes[0])).toBe(hashRecoveryCode(codes[0].toLowerCase().replace("-", "")));
  });
});

describe("RBAC 12-Role Permission Matrix & Single Source of Truth", () => {
  it("defines all 12+ enterprise admin roles with valid permission keys", () => {
    const allKeys = new Set(MASTER_PERMISSIONS.map((p) => p.key));
    expect(ROLE_PERMISSION_DEFAULTS.SUPER_ADMIN.perms.length).toBe(MASTER_PERMISSIONS.length);
    expect(ROLE_PERMISSION_DEFAULTS.RTO_MANAGER.perms).toContain("rto.verify");
    expect(ROLE_PERMISSION_DEFAULTS.RTO_MANAGER.perms).not.toContain("users.manage");

    for (const [, def] of Object.entries(ROLE_PERMISSION_DEFAULTS)) {
      for (const p of def.perms) {
        expect(allKeys.has(p)).toBe(true);
      }
    }
  });

  it("changing User.role enum alone grants NO permission without UserRoleAssignment", async () => {
    const spy = vi.spyOn(prisma.user, "findUnique").mockResolvedValue({
      status: "ACTIVE",
      restrictedModules: [],
      userRoles: [], // No UserRoleAssignment rows even if User.role enum is SUPER_ADMIN
    } as never);

    const perms = await getUserPermissions("user-with-enum-only");
    expect(perms).toEqual([]);
    spy.mockRestore();
  });
});

describe("OTP Stub Production Guard", () => {
  it("rejects stub OTP 1234 in production even if OTP_STUB_ENABLED=true", () => {
    expect(isOtpStubAllowed("production", true)).toBe(false);
    expect(isOtpStubAllowed("production", false)).toBe(false);
    expect(isOtpStubAllowed("development", false)).toBe(false);
    expect(isOtpStubAllowed("development", true)).toBe(true);
  });
});

describe("TOTP 2FA Verification", () => {
  it("validates generated 6-digit TOTP codes", () => {
    const secret = new OTPAuth.Secret({ size: 20 });
    const totp = new OTPAuth.TOTP({
      issuer: "Sorts Vahan",
      label: "admin@sortsvahan.in",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret,
    });
    const code = totp.generate();
    expect(totp.validate({ token: code, window: 1 })).toBe(0);
    expect(totp.validate({ token: "000000", window: 0 })).toBeNull();
  });
});
