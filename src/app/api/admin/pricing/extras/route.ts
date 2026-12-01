import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { revalidateCatalog } from "@/lib/catalog";
import { slugify } from "@/lib/utils";
import { errorResponse } from "@/lib/http-error";
import { audit, bustPricing, pricingGuard } from "@/modules/pricing/server/admin";

/**
 * POST — one endpoint for the smaller pricing tables that had no admin screen:
 *   offer      (vehicle_offers)                 pricing.rule.edit
 *   tp         (insurance third-party rates)    insurance.manage
 *   od         (insurance own-damage estimates) insurance.manage
 *   accessory  (dealer accessories per variant)  charges.manage
 *   city       (cities used for pricing/leads)  rto.edit
 * Each body has { entity, action, ... }. Amounts are in rupees.
 */

const date = z.coerce.date();
const stateCode = z.string().regex(/^[A-Z]{2}$/, "State code like KA");

const OfferCreate = z
  .object({
    modelId: z.string().min(1).nullable().default(null),
    variantId: z.string().min(1).nullable().default(null),
    type: z.enum(["MANUFACTURER", "DEALER", "EXCHANGE", "CORPORATE", "FESTIVAL", "CASH", "SCRAPPAGE", "EV_INCENTIVE"]),
    title: z.string().trim().min(3).max(120),
    amountRupees: z.number().positive().nullable().default(null),
    pct: z.number().positive().max(100).nullable().default(null),
    stateCodes: z.array(stateCode).default([]),
    validFrom: date,
    validTo: date,
    stackable: z.boolean().default(false),
    source: z.string().trim().min(3).max(200),
  })
  .refine((o) => o.modelId || o.variantId, { message: "Pick a model or a variant" })
  .refine((o) => (o.amountRupees === null) !== (o.pct === null), { message: "Give either an amount or a percentage" })
  .refine((o) => o.validTo > o.validFrom, { message: "Valid-to must be after valid-from" });

const TpCreate = z.object({
  vehicleType: z.enum(["CAR", "BIKE"]),
  unit: z.enum(["CC", "KW"]).default("CC"),
  rangeFrom: z.number().int().min(0),
  rangeTo: z.number().int().positive().nullable().default(null),
  termYears: z.number().int().min(1).max(5),
  premiumRupees: z.number().positive(),
  effectiveFrom: date,
  source: z.string().trim().min(3).max(200),
});

const OdCreate = z.object({
  vehicleType: z.enum(["CAR", "BIKE"]),
  stateCode: stateCode.nullable().default(null),
  zone: z.enum(["ALL", "A", "B"]).default("ALL"),
  ccFrom: z.number().int().min(0).default(0),
  ccTo: z.number().int().positive().nullable().default(null),
  kwFrom: z.number().min(0).default(0),
  kwTo: z.number().positive().nullable().default(null),
  fuels: z.array(z.string().trim().min(2)).default([]),
  ratePct: z.number().positive().max(20),
  depreciationPct: z.number().min(0).max(90).default(5),
  gstPct: z.number().min(0).max(28).default(18),
  includesTp: z.boolean().default(false),
  effectiveFrom: date,
  source: z.string().trim().min(3).max(200),
});

const AccessoryCreate = z.object({
  variantId: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  priceRupees: z.number().positive(),
  optional: z.boolean().default(true),
});

const CityCreate = z.object({
  name: z.string().trim().min(2).max(80),
  stateCode,
  isPopular: z.boolean().default(false),
});

const Body = z.discriminatedUnion("entity", [
  z.object({ entity: z.literal("offer"), action: z.enum(["create", "toggle", "delete"]), data: OfferCreate.optional(), id: z.string().optional(), active: z.boolean().optional() }),
  z.object({ entity: z.literal("tp"), action: z.enum(["create", "end", "delete"]), data: TpCreate.optional(), id: z.string().optional() }),
  z.object({ entity: z.literal("od"), action: z.enum(["create", "end", "delete"]), data: OdCreate.optional(), id: z.string().optional() }),
  z.object({ entity: z.literal("accessory"), action: z.enum(["create", "delete"]), data: AccessoryCreate.optional(), id: z.string().optional() }),
  z.object({ entity: z.literal("city"), action: z.enum(["create", "popular"]), data: CityCreate.optional(), id: z.string().optional(), isPopular: z.boolean().optional() }),
]);

const PERMISSION = { offer: "pricing.rule.edit", tp: "insurance.manage", od: "insurance.manage", accessory: "charges.manage", city: "rto.edit" } as const;
const paise = (rupees: number) => BigInt(Math.round(rupees * 100));
const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

export async function POST(req: NextRequest) {
  try {
    const parsed = Body.safeParse(await req.json());
    if (!parsed.success) {
      const i = parsed.error.issues[0];
      return bad(i ? `${i.path.join(".") || "request"}: ${i.message}` : "Invalid request");
    }
    const b = parsed.data;
    const g = await pricingGuard(PERMISSION[b.entity]);
    if (!g.ok) return g.res;
    const uid = g.session.userId;

    switch (b.entity) {
      case "offer": {
        if (b.action === "create") {
          const d = b.data;
          if (!d) return bad("data required");
          const offer = await prisma.vehicleOffer.create({
            data: {
              modelId: d.modelId,
              variantId: d.variantId,
              type: d.type,
              title: d.title,
              amountPaise: d.amountRupees === null ? null : paise(d.amountRupees),
              pct: d.pct,
              stateCodes: d.stateCodes,
              cityIds: [],
              validFrom: d.validFrom,
              validTo: d.validTo,
              stackable: d.stackable,
              source: d.source,
            },
          });
          await audit(uid, "OFFER_CREATE", "VehicleOffer", offer.id, d);
        } else if (b.action === "toggle") {
          if (!b.id || typeof b.active !== "boolean") return bad("id and active required");
          await prisma.vehicleOffer.update({ where: { id: b.id }, data: { active: b.active } });
          await audit(uid, b.active ? "OFFER_ACTIVATE" : "OFFER_PAUSE", "VehicleOffer", b.id);
        } else {
          if (!b.id) return bad("id required");
          await prisma.vehicleOffer.delete({ where: { id: b.id } });
          await audit(uid, "OFFER_DELETE", "VehicleOffer", b.id);
        }
        bustPricing();
        return NextResponse.json({ ok: true });
      }

      case "tp":
      case "od": {
        const table = b.entity === "tp" ? prisma.insuranceTpRate : prisma.insuranceOdEstimateRule;
        const label = b.entity === "tp" ? "InsuranceTpRate" : "InsuranceOdEstimateRule";
        if (b.action === "create") {
          if (!b.data) return bad("data required");
          let createdId: string;
          if (b.entity === "tp") {
            const { premiumRupees, ...rest } = b.data as z.infer<typeof TpCreate>;
            createdId = (await prisma.insuranceTpRate.create({ data: { ...rest, premiumPaise: paise(premiumRupees) } })).id;
          } else {
            const od = b.data as z.infer<typeof OdCreate>;
            createdId = (await prisma.insuranceOdEstimateRule.create({ data: { ...od, ageBand: "NEW" } })).id;
          }
          await audit(uid, "INSURANCE_RATE_CREATE", label, createdId, b.data);
        } else {
          if (!b.id) return bad("id required");
          if (b.action === "end") {
            // Rates are versioned: ending keeps the history, deleting removes a mistake.
            await (table as typeof prisma.insuranceTpRate).update({ where: { id: b.id }, data: { effectiveTo: new Date() } });
            await audit(uid, "INSURANCE_RATE_END", label, b.id);
          } else {
            await (table as typeof prisma.insuranceTpRate).delete({ where: { id: b.id } });
            await audit(uid, "INSURANCE_RATE_DELETE", label, b.id);
          }
        }
        bustPricing();
        return NextResponse.json({ ok: true });
      }

      case "accessory": {
        if (b.action === "create") {
          if (!b.data) return bad("data required");
          const variant = await prisma.variant.findUnique({ where: { id: b.data.variantId }, select: { id: true } });
          if (!variant) return bad("Unknown variant");
          const acc = await prisma.accessory.create({
            data: { variantId: b.data.variantId, name: b.data.name, pricePaise: paise(b.data.priceRupees), optional: b.data.optional },
          });
          await audit(uid, "ACCESSORY_CREATE", "Accessory", acc.id, b.data);
        } else {
          if (!b.id) return bad("id required");
          await prisma.accessory.delete({ where: { id: b.id } });
          await audit(uid, "ACCESSORY_DELETE", "Accessory", b.id);
        }
        return NextResponse.json({ ok: true });
      }

      case "city": {
        if (b.action === "create") {
          if (!b.data) return bad("data required");
          const st = await prisma.state.findUnique({ where: { code: b.data.stateCode }, select: { name: true } });
          if (!st) return bad("Unknown state code");
          const slug = slugify(b.data.name);
          const clash = await prisma.city.findUnique({ where: { slug }, select: { id: true } });
          const city = await prisma.city.create({
            data: { name: b.data.name, slug: clash ? `${slug}-${b.data.stateCode.toLowerCase()}` : slug, state: st.name, stateCode: b.data.stateCode, isPopular: b.data.isPopular },
          });
          await audit(uid, "CITY_CREATE", "City", city.id, b.data);
        } else {
          if (!b.id || typeof b.isPopular !== "boolean") return bad("id and isPopular required");
          await prisma.city.update({ where: { id: b.id }, data: { isPopular: b.isPopular } });
          await audit(uid, "CITY_POPULAR", "City", b.id, { isPopular: b.isPopular });
        }
        revalidateCatalog("cities");
        return NextResponse.json({ ok: true });
      }
    }
  } catch (err) {
    return errorResponse(err);
  }
}
