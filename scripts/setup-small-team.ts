import { PrismaClient, type UserRole } from "@prisma/client";
import { hashPassword } from "../src/lib/auth";
import { ensureRbacSeeded } from "../src/lib/rbac";

const prisma = new PrismaClient();

const SMALL_TEAM: Array<{ name: string; email: string; role: UserRole; password: string }> = [
  { name: "Arjun Mehta (Super Admin)", email: "admin@gaadihub.in", role: "SUPER_ADMIN", password: "SortsVahan@2026!" },
  { name: "Operations Admin", email: "ops-admin@sortsvahan.in", role: "ADMIN", password: "SortsVahan@2026!" },
  { name: "Catalog & Tax Maker", email: "maker@sortsvahan.in", role: "DATA_ENTRY", password: "SortsVahan@2026!" },
  { name: "Data Reviewer (Checker)", email: "checker@sortsvahan.in", role: "DATA_REVIEWER", password: "SortsVahan@2026!" },
  { name: "Partner Dealer", email: "dealer@sortsvahan.in", role: "DEALER", password: "SortsVahan@2026!" },
  { name: "Sample Buyer", email: "buyer@sortsvahan.in", role: "USER", password: "SortsVahan@2026!" },
];

async function main() {
  await ensureRbacSeeded();

  // Remove unwanted legacy sample staff accounts
  const deleted = await prisma.user.deleteMany({
    where: { email: { in: ["editor@gaadihub.in", "ads@gaadihub.in"] } },
  });
  console.log(`[small-team] removed ${deleted.count} unwanted legacy staff account(s).`);

  for (const u of SMALL_TEAM) {
    const passwordHash = await hashPassword(u.password);
    const user = await prisma.user.upsert({
      where: { email: u.email },
      create: {
        name: u.name,
        email: u.email,
        passwordHash,
        role: u.role,
        status: "ACTIVE",
        twoFaEnabled: false,
      },
      update: {
        name: u.name,
        passwordHash,
        role: u.role,
        status: "ACTIVE",
        twoFaEnabled: false,
      },
    });

    if (u.role !== "USER" && u.role !== "DEALER") {
      const roleRecord = await prisma.roleRecord.findUnique({ where: { key: u.role } });
      if (roleRecord) {
        await prisma.userRoleAssignment.deleteMany({ where: { userId: user.id } });
        await prisma.userRoleAssignment.create({
          data: { userId: user.id, roleId: roleRecord.id, assignedBy: "system:small-team" },
        });
      }
    }
    console.log(`[small-team] synced ${u.role}: ${u.email}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
