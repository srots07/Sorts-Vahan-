import { PrismaClient } from "@prisma/client";
import { env } from "@/lib/env";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const PLACEHOLDER_DB = "postgresql://skip-env-validation@localhost/skip";

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(env.DATABASE_URL !== PLACEHOLDER_DB && env.DATABASE_URL !== process.env.DATABASE_URL
      ? { datasourceUrl: env.DATABASE_URL }
      : {}),
    log: env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

