import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { AccountStatus, UserRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashPassword, ADMIN_ROLES, type SessionPayload } from "@/lib/auth";
import { ensureRbacSeeded, requirePermission, CUSTOMER_ROLE, MASTER_PERMISSIONS } from "@/lib/rbac";
import { recordAudit } from "@/lib/audit";
import { checkSecondFactor } from "@/lib/totp";
import { HttpError, errorResponse } from "@/lib/http-error";

/** Staff role keys: the admin roles (never the customer USER role or DEALER). */
const STAFF_ROLE_KEYS: UserRole[] = ADMIN_ROLES;

const CreateAdminSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  phone: z.string().optional(),
  password: z.string().min(8),
  role: z.enum(STAFF_ROLE_KEYS as [UserRole, ...UserRole[]]),
  designation: z.string().optional(),
  department: z.string().optional(),
  employeeId: z.string().optional(),
  restrictedModules: z.array(z.string()).default([]),
});

const STATUSES: AccountStatus[] = ["ACTIVE", "SUSPENDED", "PENDING"];

/** Puts the user on exactly one RBAC role (the matching RoleRecord) and mirrors it on User.role for display. */
async function assignRole(userId: string, roleKey: UserRole, actor: SessionPayload) {
  if (roleKey === "SUPER_ADMIN" && actor.role !== "SUPER_ADMIN") {
    throw new HttpError(403, "Only a Super Admin can grant the Super Admin role.");
  }
  const roleRecord = await prisma.roleRecord.findUnique({ where: { key: roleKey } });
  if (!roleRecord) throw new HttpError(400, `Role ${roleKey} has no permission set yet. Run "npm run rbac:seed".`);
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { role: roleKey } }),
    prisma.userRoleAssignment.deleteMany({ where: { userId } }),
    prisma.userRoleAssignment.create({ data: { userId, roleId: roleRecord.id, assignedBy: actor.userId } }),
  ]);
}

export async function GET() {
  try {
    await requirePermission("users.manage");
    await ensureRbacSeeded();

    const [users, roles, permissions, accessRequests] = await Promise.all([
      prisma.user.findMany({
        where: { role: { notIn: ["USER", "DEALER"] } },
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
        // The customer role is not a staff role: it is never assigned here and must never hold permissions.
        where: { key: { not: CUSTOMER_ROLE.key } },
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
    return errorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission("users.manage");
    await ensureRbacSeeded();
    const parsed = CreateAdminSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }
    const d = parsed.data;
    const email = d.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "User with this email already exists" }, { status: 409 });
    }
    if (d.role === "SUPER_ADMIN" && session.role !== "SUPER_ADMIN") {
      return NextResponse.json({ error: "Only a Super Admin can create another Super Admin." }, { status: 403 });
    }

    const created = await prisma.user.create({
      data: {
        name: d.name,
        email,
        phone: d.phone?.trim() || null,
        passwordHash: await hashPassword(d.password),
        role: d.role,
        designation: d.designation?.trim() || null,
        department: d.department?.trim() || null,
        employeeId: d.employeeId?.trim() || null,
        restrictedModules: d.restrictedModules,
        status: "ACTIVE",
        emailVerifiedAt: new Date(),
      },
      select: { id: true, name: true, email: true, role: true, status: true },
    });
    await assignRole(created.id, d.role, session);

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
    return errorResponse(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requirePermission("users.manage");
    const body = await req.json();

    if (body.action === "updateUser") {
      const { userId, role, status, designation, department, restrictedModules } = body;
      if (!userId) return NextResponse.json({ error: "userId required" }, { status: 400 });
      if (userId === session.userId && (role || status)) {
        return NextResponse.json({ error: "You can't change your own role or status. Ask another admin." }, { status: 400 });
      }
      if (role && !STAFF_ROLE_KEYS.includes(role)) return NextResponse.json({ error: "Unknown role" }, { status: 400 });
      if (status && !STATUSES.includes(status)) return NextResponse.json({ error: "Unknown status" }, { status: 400 });

      const prev = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true, status: true, designation: true, department: true, restrictedModules: true },
      });
      if (!prev) return NextResponse.json({ error: "User not found" }, { status: 404 });
      if (prev.role === "SUPER_ADMIN" && session.role !== "SUPER_ADMIN") {
        return NextResponse.json({ error: "Only a Super Admin can change another Super Admin." }, { status: 403 });
      }

      if (role && role !== prev.role) await assignRole(userId, role, session);
      const updated = await prisma.user.update({
        where: { id: userId },
        data: {
          ...(status ? { status: status as AccountStatus } : {}),
          ...(typeof designation === "string" ? { designation } : {}),
          ...(typeof department === "string" ? { department } : {}),
          ...(Array.isArray(restrictedModules) ? { restrictedModules } : {}),
        },
        select: { id: true, role: true, status: true, designation: true, department: true, restrictedModules: true },
      });
      // A suspended account must lose its open sessions right away, not when the cookie expires.
      if (status === "SUSPENDED") {
        await prisma.adminSession.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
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
      if (!roleId || !Array.isArray(permissionKeys)) return NextResponse.json({ error: "roleId and permissionKeys required" }, { status: 400 });
      const role = await prisma.roleRecord.findUnique({ where: { id: roleId } });
      if (!role) return NextResponse.json({ error: "Role not found" }, { status: 404 });
      if (role.key === "SUPER_ADMIN") return NextResponse.json({ error: "Super Admin always has every permission." }, { status: 400 });
      if (role.key === CUSTOMER_ROLE.key) return NextResponse.json({ error: "The customer role can't hold admin permissions." }, { status: 400 });
      const perms = await prisma.permission.findMany({ where: { key: { in: permissionKeys } } });
      await prisma.$transaction([
        prisma.rolePermission.deleteMany({ where: { roleId } }),
        prisma.rolePermission.createMany({ data: perms.map((p) => ({ roleId, permissionId: p.id })) }),
      ]);
      await recordAudit({
        userId: session.userId,
        action: "UPDATE_ROLE_PERMISSIONS",
        entity: "RoleRecord",
        entityId: roleId,
        newValue: { permissionKeys: perms.map((p) => p.key) },
        req,
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "reviewAccessRequest") {
      const { requestId, decision } = body as { requestId: string; decision: "APPROVED" | "REJECTED" };
      if (decision !== "APPROVED" && decision !== "REJECTED") return NextResponse.json({ error: "Unknown decision" }, { status: 400 });
      const reqRow = await prisma.accessRequest.findUnique({ where: { id: requestId } });
      if (!reqRow) return NextResponse.json({ error: "Request not found" }, { status: 404 });
      if (reqRow.status !== "PENDING") return NextResponse.json({ error: `Request already ${reqRow.status.toLowerCase()}` }, { status: 409 });
      if (reqRow.userId === session.userId) return NextResponse.json({ error: "You can't approve your own request." }, { status: 400 });
      if (decision === "APPROVED") {
        const roleKey = reqRow.requestedRoleKey as UserRole;
        if (!STAFF_ROLE_KEYS.includes(roleKey)) return NextResponse.json({ error: "Requested role no longer exists" }, { status: 400 });
        // Grants the real RBAC role (permissions), not only the display role name.
        await assignRole(reqRow.userId, roleKey, session);
      }
      await prisma.accessRequest.update({
        where: { id: requestId },
        data: { status: decision, reviewedBy: session.userId, reviewedAt: new Date() },
      });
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
      if (targetUserId === session.userId) {
        return NextResponse.json({ error: "Reset your own 2FA from Security → Authenticator." }, { status: 400 });
      }
      const actor = await prisma.user.findUnique({ where: { id: session.userId } });
      if (!actor?.twoFaEnabled || !actor.totpSecretEncrypted) {
        return NextResponse.json({ error: "Super Admin must have 2FA enabled to reset another admin's 2FA" }, { status: 403 });
      }
      const check = checkSecondFactor({ ...actor, recoveryCodesHash: [] }, adminTotpCode);
      if (!check.ok) {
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
    return errorResponse(err);
  }
}
