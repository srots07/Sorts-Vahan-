/**
 * Create missing permissions and system roles, and give SUPER_ADMIN every permission.
 * Additive and idempotent: it never removes a permission or changes a role an admin has edited.
 *
 *   npm run rbac:seed
 */
import { ensureRbacSeeded } from "../src/lib/rbac";
import { prisma } from "../src/lib/prisma";

ensureRbacSeeded()
  .then(async () => {
    const roles = await prisma.roleRecord.findMany({ select: { key: true, _count: { select: { permissions: true } } }, orderBy: { key: "asc" } });
    console.log(roles.map((r) => `${r.key}: ${r._count.permissions} permissions`).join("\n"));
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
