/**
 * Reference data only: the RBAC permissions and roles the app's access checks rely on, including the USER (customer)
 * role. Everything else (catalogue, prices, locations, content, users) lives in the database and is managed in Admin
 * or loaded by the import scripts; this seed neither creates nor deletes any of it.
 *
 * Additive and safe to re-run: it only adds missing rows and never removes permissions an admin changed.
 * Refuses NODE_ENV=production and any remote database not named in SEED_ALLOW_REMOTE (scripts/db/targets.mjs).
 * For production, `npm run rbac:seed` adds missing permissions and staff roles.
 *
 *   npm run db:seed
 */
import { PrismaClient } from "@prisma/client";
import { CUSTOMER_ROLE, MASTER_PERMISSIONS, ROLE_PERMISSION_DEFAULTS } from "../src/lib/rbac-catalog";
import { assertSeedTarget } from "../scripts/db/targets.mjs";

let target: ReturnType<typeof assertSeedTarget>;
try {
  target = assertSeedTarget("prisma/seed.ts");
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
}

const prisma = new PrismaClient();

/**
 * Same rules as ensureRbacSeeded(): add what is missing, never strip permissions an admin changed,
 * SUPER_ADMIN always holds every permission. Also creates the customer role (no permissions).
 */
async function seedRbac() {
  for (const p of MASTER_PERMISSIONS) {
    await prisma.permission.upsert({ where: { key: p.key }, update: {}, create: p });
  }
  const permIdByKey = new Map((await prisma.permission.findMany({ select: { id: true, key: true } })).map((p) => [p.key, p.id]));

  const roles: Array<[string, { name: string; description: string; perms: string[] }]> = [
    ...Object.entries(ROLE_PERMISSION_DEFAULTS),
    [CUSTOMER_ROLE.key, { name: CUSTOMER_ROLE.name, description: CUSTOMER_ROLE.description, perms: [] }],
  ];
  for (const [key, def] of roles) {
    const role = await prisma.roleRecord.upsert({
      where: { key },
      update: {},
      create: { key, name: def.name, description: def.description, isSystem: true },
    });
    const isSuperAdmin = key === "SUPER_ADMIN";
    if (!isSuperAdmin && (await prisma.rolePermission.count({ where: { roleId: role.id } })) > 0) continue;
    const data = (isSuperAdmin ? [...permIdByKey.keys()] : def.perms).flatMap((k) => {
      const permissionId = permIdByKey.get(k);
      return permissionId ? [{ roleId: role.id, permissionId }] : [];
    });
    if (data.length > 0) await prisma.rolePermission.createMany({ data, skipDuplicates: true });
  }
}

async function main() {
  console.log(`Seeding RBAC reference data into ${target.local ? "local" : "remote"} database ${target.endpoint}/${target.database} ...`);
  await seedRbac();
  const [permissions, roles, links] = await Promise.all([
    prisma.permission.count(),
    prisma.roleRecord.count(),
    prisma.rolePermission.count(),
  ]);
  console.log(`Done: ${permissions} permissions, ${roles} roles, ${links} role-permission links.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
