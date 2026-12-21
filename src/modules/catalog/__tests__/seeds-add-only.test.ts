import type { PrismaClient } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

/** A stand-in Prisma client that records every `model.method` call. `full` = every looked-up row already exists. */
function fakePrisma(full: boolean, rows: Record<string, unknown[]> = {}) {
  const calls: { name: string; args: unknown }[] = [];
  const model = (m: string) =>
    new Proxy(
      {},
      {
        get: (_, method: string) => async (args: unknown) => {
          calls.push({ name: `${m}.${method}`, args });
          if (method === "findMany") return full ? (rows[m] ?? []) : [];
          if (method === "findUnique" || method === "findFirst") return full || m === "user" ? { id: "x", deletedAt: null, media: [{ id: "x" }] } : null;
          if (method === "count") return 0;
          return { id: "x", slug: (args as { where?: { slug?: string } })?.where?.slug ?? "x" };
        },
      },
    );
  const client: unknown = new Proxy(
    {},
    {
      get: (_, key: string) => {
        if (key === "$transaction") return async (fn: (tx: unknown) => unknown) => fn(client);
        // Raw SQL: only addBrandType (appends a missing vehicle type) and the no-op enum guard.
        if (key.startsWith("$")) return async () => 0;
        return model(key);
      },
    },
  );
  return { prisma: client as PrismaClient, calls };
}

async function runAll(prisma: PrismaClient) {
  const { ensureCarBrandsSeeded } = await import("../car-brands-seed");
  const { ensureBikeBrandsSeeded } = await import("../bike-brands-seed");
  const { ensureTrucksSeeded } = await import("../trucks-seed");
  const { ensureAutosAndTrailersSeeded } = await import("../autos-trailers-seed");
  const { ensureNewsSeeded } = await import("../news-seed");
  for (const seed of [ensureCarBrandsSeeded, ensureBikeBrandsSeeded, ensureTrucksSeeded, ensureAutosAndTrailersSeeded, ensureNewsSeeded]) await seed(prisma);
}

const writes = (calls: { name: string }[]) => calls.map((c) => c.name).filter((n) => /\.(create|createMany|update|updateMany|upsert|delete|deleteMany)$/.test(n));

describe("catalogue seeds", () => {
  beforeEach(() => vi.resetModules()); // each seed remembers that it ran

  it("never update or delete", async () => {
    for (const full of [false, true]) {
      vi.resetModules();
      const { prisma, calls } = fakePrisma(full);
      await runAll(prisma);
      expect(writes(calls).filter((n) => /\.(update|updateMany|delete|deleteMany)$/.test(n))).toEqual([]);
      for (const c of calls) if (c.name.endsWith(".upsert")) expect((c.args as { update: object }).update).toEqual({});
    }
  });

  it("create the records an empty database is missing", async () => {
    const { prisma, calls } = fakePrisma(false);
    await runAll(prisma);
    const made = new Set(writes(calls));
    for (const n of ["model.create", "variant.create", "exShowroomPrice.create", "insuranceTpRate.createMany", "insuranceOdEstimateRule.createMany", "pricingRule.createMany"]) {
      expect(made).toContain(n);
    }
  });

  it("leave existing models and rates alone", async () => {
    const vehicles = ["TRUCK", "AUTO"];
    const rates = vehicles.flatMap((vehicleType) => ["CC", "KW"].map((unit) => ({ vehicleType, unit })));
    const od = vehicles.flatMap((vehicleType) => ["A", "B"].map((zone) => ({ vehicleType, zone })));
    const first = fakePrisma(false);
    await runAll(first.prisma);
    const rules = first.calls.filter((c) => c.name === "pricingRule.createMany").flatMap((c) => (c.args as { data: unknown[] }).data);

    vi.resetModules();
    const { prisma, calls } = fakePrisma(true, { insuranceTpRate: rates, insuranceOdEstimateRule: od, pricingRule: rules });
    await runAll(prisma);
    const made = writes(calls);
    for (const n of ["model.create", "variant.create", "media.create", "insuranceTpRate.createMany", "insuranceOdEstimateRule.createMany", "pricingRule.createMany"]) {
      expect(made).not.toContain(n);
    }
  });
});
