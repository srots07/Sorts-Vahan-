import { prisma } from "@/lib/prisma";
import { getSession, isAdminRole, isAllowedAdminEmail, isTwoFaValid, REQUIRE_ADMIN_2FA, type SessionPayload } from "@/lib/auth";
import { HttpError } from "@/lib/http-error";
import { MASTER_PERMISSIONS, ROLE_PERMISSION_DEFAULTS } from "@/lib/rbac-catalog";

export { CUSTOMER_ROLE, MASTER_PERMISSIONS, ROLE_PERMISSION_DEFAULTS, type PermissionDef } from "@/lib/rbac-catalog";

export async function ensureRbacSeeded() {
  const permCount = await prisma.permission.count();
  if (permCount < MASTER_PERMISSIONS.length) {
    for (const p of MASTER_PERMISSIONS) {
      await prisma.permission.upsert({
        where: { key: p.key },
        update: { label: p.label, module: p.module, description: p.description },
        create: p,
      });
    }
  }

  const allPerms = await prisma.permission.findMany();
  const permByKey = new Map(allPerms.map((p) => [p.key, p.id]));

  const roleCount = await prisma.roleRecord.count();
  if (roleCount < Object.keys(ROLE_PERMISSION_DEFAULTS).length) {
    for (const [key, def] of Object.entries(ROLE_PERMISSION_DEFAULTS)) {
      const role = await prisma.roleRecord.upsert({
        where: { key },
        update: { name: def.name, description: def.description },
        create: { key, name: def.name, description: def.description, isSystem: true },
      });
      const existing = await prisma.rolePermission.count({ where: { roleId: role.id } });
      if (existing === 0) {
        const rows = def.perms
          .map((pk) => permByKey.get(pk))
          .filter((id): id is string => Boolean(id))
          .map((permissionId) => ({ roleId: role.id, permissionId }));
        if (rows.length > 0) {
          await prisma.rolePermission.createMany({ data: rows, skipDuplicates: true });
        }
      }
    }
  }

  // SUPER_ADMIN holds every permission by definition. Other roles keep admin edits (seeded only when empty),
  // but a SUPER_ADMIN seeded before newer permissions existed must still get them.
  const superAdmin = await prisma.roleRecord.findUnique({ where: { key: "SUPER_ADMIN" }, select: { id: true } });
  if (superAdmin) {
    await prisma.rolePermission.createMany({
      data: allPerms.map((p) => ({ roleId: superAdmin.id, permissionId: p.id })),
      skipDuplicates: true,
    });
  }
}

/**
 * Single source of truth for permissions: reads ONLY UserRoleAssignment -> RolePermission.
 * User.role enum is legacy/display only and grants NO permissions on its own.
 */
export async function getUserPermissions(userId: string): Promise<string[]> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      status: true,
      restrictedModules: true,
      userRoles: {
        include: {
          role: {
            include: {
              permissions: { include: { permission: true } },
            },
          },
        },
      },
    },
  });

  if (!user || user.status === "SUSPENDED" || user.status === "LOCKED") {
    return [];
  }

  const permSet = new Set<string>();
  for (const ur of user.userRoles) {
    for (const rp of ur.role.permissions) {
      permSet.add(rp.permission.key);
    }
  }

  const restricted = new Set(user.restrictedModules || []);
  if (restricted.size > 0) {
    for (const p of MASTER_PERMISSIONS) {
      if (restricted.has(p.module)) permSet.delete(p.key);
    }
  }

  return Array.from(permSet);
}

export async function hasPermission(session: SessionPayload | null, permissionKey: string): Promise<boolean> {
  if (!session) return false;
  const perms = await getUserPermissions(session.userId);
  return perms.includes(permissionKey);
}

/** A signed-in staff session that has finished 2FA, plus its effective permission keys. */
export async function requireStaffSession(): Promise<{ session: SessionPayload; permissions: Set<string> }> {
  const session = await getSession();
  if (!session) {
    throw new HttpError(401, "Unauthorized: login required");
  }
  if (!isAdminRole(session.role) || !isAllowedAdminEmail(session.email)) {
    throw new HttpError(403, "Forbidden: staff account required");
  }
  if (REQUIRE_ADMIN_2FA && !isTwoFaValid(session)) {
    throw new HttpError(403, "Forbidden: 2FA verification required");
  }
  return { session, permissions: new Set(await getUserPermissions(session.userId)) };
}

const label = (key: string) => MASTER_PERMISSIONS.find((p) => p.key === key)?.label ?? key;

/** Throws 401/403 unless the signed-in staff member holds `permissionKey`. */
export async function requirePermission(permissionKey: string): Promise<SessionPayload> {
  const { session, permissions } = await requireStaffSession();
  if (!permissions.has(permissionKey)) {
    throw new HttpError(403, `Forbidden: you need the "${label(permissionKey)}" permission (${permissionKey}).`);
  }
  return session;
}

/** Throws 401/403 unless the signed-in staff member holds at least one of `keys`. */
export async function requireAnyPermission(keys: string[]): Promise<{ session: SessionPayload; permissions: Set<string> }> {
  const ctx = await requireStaffSession();
  if (!keys.some((k) => ctx.permissions.has(k))) {
    throw new HttpError(403, `Forbidden: you need one of these permissions: ${keys.map(label).join(", ")}.`);
  }
  return ctx;
}

