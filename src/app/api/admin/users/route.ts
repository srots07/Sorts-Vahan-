import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { ensureRbacSeeded, requirePermission, MASTER_PERMISSIONS } from "@/lib/rbac";
import { decryptSecret } from "@/lib/crypto";
import { recordAudit } from "@/lib/audit";
import * as OTPAuth from "otpauth";
import type { AccountStatus, UserRole } from "@prisma/client";

const CreateAdminSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(8),
  role: z.string().min(2),
  designation: z.string().optional(),
  department: z.string().optional(),
  employeeId: z.string().optional(),
  restrictedModules: z.array(z.string()).default([]),
});

export async function GET() {
  try {
    await requirePermission("users.manage");
    await ensureRbacSeeded();

    const [users, roles, permissions, accessRequests] = await Promise.all([
      prisma.user.findMany({
        where: { role: { not: "USER" } },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          designation: true,
          department: true,
          employeeId: true,
          status: true,
          twoFaEnabled: true,
          lastLoginAt: true,
          restrictedModules: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.roleRecord.findMany({
        include: { permissions: { include: { permission: true } } },
        orderBy: { key: "asc" },
      }),
      prisma.permission.findMany({ orderBy: [{ module: "asc" }, { key: "asc" }] }),
      prisma.accessRequest.findMany({
        include: { user: { select: { name: true, email: true } } },
        orderBy: { createdAt: "desc" },
        take: 30,
      }),
    ]);

    return NextResponse.json({
      users,
      roles: roles.map((r) => ({
        id: r.id,
        key: r.key,
        name: r.name,
        description: r.description,
        isSystem: r.isSystem,
        permissionKeys: r.permissions.map((rp) => rp.permission.key),
      })),
      permissions: permissions.length ? permissions : MASTER_PERMISSIONS,
      accessRequests,
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Forbidden" }, { status: 403 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission("users.manage");
    await ensureRbacSeeded();
    const body = await req.json();
    const parsed = CreateAdminSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    const d = parsed.data;
    const email = d.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "User with this email already exists" }, { status: 409 });
    }

    const passwordHash = await hashPassword(d.password);
    const created = await prisma.user.create({
      data: {
        name: d.name.trim(),
        email,
        phone: d.phone?.trim() || null,
        passwordHash,
        role: d.role as UserRole,
        designation: d.designation?.trim() || null,
        department: d.department?.trim() || null,
        employeeId: d.employeeId?.trim() || null,
        restrictedModules: d.restrictedModules,
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
      },
      select: { id: true, name: true, email: true, role: true, status: true },
    });

    const roleRecord = await prisma.roleRecord.findUnique({ where: { key: d.role } });
    if (roleRecord) {
      await prisma.userRoleAssignment.create({
        data: { userId: created.id, roleId: roleRecord.id, assignedBy: session.userId },
      });
    }

    await recordAudit({
      userId: session.userId,
      action: "CREATE_ADMIN_USER",
      entity: "User",
      entityId: created.id,
      newValue: created,
      req,
    });

    return NextResponse.json({ ok: true, user: created });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requirePermission("users.manage");
    const body = await req.json();

    if (body.action === "updateUser") {
      const { userId, role, status, designation, department, restrictedModules } = body;
      if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });
      const prev = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true, status: true, designation: true, department: true, restrictedModules: true },
      });
      const updated = await prisma.user.update({
        where: { id: userId },
        data: {
          ...(role ? { role: role as UserRole } : {}),
          ...(status ? { status: status as AccountStatus } : {}),
          ...(typeof designation === "string" ? { designation } : {}),
          ...(typeof department === "string" ? { department } : {}),
          ...(Array.isArray(restrictedModules) ? { restrictedModules } : {}),
        },
        select: { id: true, role: true, status: true, designation: true, department: true, restrictedModules: true },
      });
      if (role) {
        const roleRecord = await prisma.roleRecord.findUnique({ where: { key: role } });
        if (roleRecord) {
          await prisma.userRoleAssignment.deleteMany({ where: { userId } });
          await prisma.userRoleAssignment.create({
            data: { userId, roleId: roleRecord.id, assignedBy: session.userId },
          });
        }
      }
      await recordAudit({
        userId: session.userId,
        action: "UPDATE_ADMIN_USER",
        entity: "User",
        entityId: userId,
        previousValue: prev,
        newValue: updated,
        req,
      });
      return NextResponse.json({ ok: true, user: updated });
    }

    if (body.action === "setRolePermissions") {
      const { roleId, permissionKeys } = body as { roleId: string; permissionKeys: string[] };
      const perms = await prisma.permission.findMany({ where: { key: { in: permissionKeys } } });
      await prisma.rolePermission.deleteMany({ where: { roleId } });
      if (perms.length > 0) {
        await prisma.rolePermission.createMany({
          data: perms.map((p) => ({ roleId, permissionId: p.id })),
        });
      }
      await recordAudit({
        userId: session.userId,
        action: "UPDATE_ROLE_PERMISSIONS",
        entity: "RoleRecord",
        entityId: roleId,
        newValue: { permissionKeys },
        req,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "reviewAccessRequest") {
      const { requestId, decision } = body as { requestId: string; decision: "APPROVED" | "REJECTED" };
      const reqRow = await prisma.accessRequest.update({
        where: { id: requestId },
        data: { status: decision, reviewedBy: session.userId, reviewedAt: new Date() },
      });
      if (decision === "APPROVED") {
        await prisma.user.update({
          where: { id: reqRow.userId },
          data: { role: reqRow.requestedRoleKey as UserRole },
        });
      }
      await recordAudit({
        userId: session.userId,
        action: `ACCESS_REQUEST_${decision}`,
        entity: "AccessRequest",
        entityId: requestId,
        approvedBy: session.userId,
        req,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "reset2fa") {
      if (session.role !== "SUPER_ADMIN") {
        return NextResponse.json({ error: "Only Super Admin can reset another admin's 2FA" }, { status: 403 });
      }
      const { targetUserId, adminTotpCode } = body as { targetUserId: string; adminTotpCode: string };
      if (!targetUserId || !adminTotpCode) {
        return NextResponse.json({ error: "targetUserId and your own 6-digit TOTP code are required" }, { status: 400 });
      }
      const actor = await prisma.user.findUnique({ where: { id: session.userId } });
      if (!actor?.twoFaEnabled || !actor.totpSecretEncrypted) {
        return NextResponse.json({ error: "Super Admin must have 2FA enabled to reset another admin's 2FA" }, { status: 403 });
      }
      const totp = new OTPAuth.TOTP({
        issuer: "Sorts Vahan",
        label: actor.email,
        algorithm: "SHA1",
        digits: 6,
        period: 30,
        secret: OTPAuth.Secret.fromBase32(decryptSecret(actor.totpSecretEncrypted)),
      });
      if (totp.validate({ token: adminTotpCode.trim(), window: 1 }) === null) {
        return NextResponse.json({ error: "Invalid Super Admin TOTP code" }, { status: 401 });
      }
      await prisma.user.update({
        where: { id: targetUserId },
        data: { twoFaEnabled: false, totpSecretEncrypted: null, recoveryCodesHash: [] },
      });
      await prisma.adminSession.updateMany({
        where: { userId: targetUserId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      await recordAudit({
        userId: session.userId,
        action: "RESET_ADMIN_2FA",
        entity: "User",
        entityId: targetUserId,
        approvedBy: session.userId,
        req,
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Forbidden" }, { status: 403 });
  }
}

