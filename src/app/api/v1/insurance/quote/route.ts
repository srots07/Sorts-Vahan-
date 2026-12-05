import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getPricingDataset, resolveExShowroom } from "@/modules/pricing/server/data";
import { computeInsurance } from "@/modules/pricing/insurance";
import { insuranceProvider } from "@/modules/pricing/server/calculate";
import { json, rateLimit, zodError } from "@/modules/pricing/server/http";

const Body = z.object({
  vehicle_variant_id: z.string().min(1).max(64),
  state_code: z.string().regex(/^[A-Z]{2}$/),
  rto_code: z.string().regex(/^[A-Z]{2}\d{1,3}[A-Z]?$/).optional(),
  type: z.enum(["COMPREHENSIVE", "THIRD_PARTY"]).default("COMPREHENSIVE"),
  addons: z.array(z.enum(["ZERO_DEP", "ENGINE_PROTECT", "RSA", "PA_COVER"])).max(4).default([]),
});

/**
 * POST /api/v1/insurance/quote — insurer quote when a provider/stored quote exists,
 * otherwise a labelled estimate (or "unavailable" when rates are missing).
 */
export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, "ins", 30);
  if (limited) return limited;
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return zodError(parsed.error);
  const b = parsed.data;

  const variant = await prisma.variant.findUnique({
    where: { id: b.vehicle_variant_id },
    include: {
      transmissionRef: { select: { powertrain: { select: { engineCc: true, motorKw: true } } } },
      model: { select: { type: true, bodyType: true, status: true, deletedAt: true } },
    },
  });
  // Do not quote unpublished / deleted catalogue via the public insurance API.
  if (!variant || variant.model.deletedAt || variant.model.status === "DRAFT") {
    return json({ error: "Variant not found" }, 404);
  }
  const ds = await getPricingDataset();
  const ex = resolveExShowroom(ds, variant.id, b.state_code, new Date(), variant.exShowroomPrice);
  if (!ex) return json({ error: "No ex-showroom price" }, 404);

  const choice = { type: b.type, addons: b.addons };
  const quote = await insuranceProvider
    .getQuote({ variantId: variant.id, stateCode: b.state_code, rtoCode: b.rto_code ?? null, exShowroomPaise: ex.pricePaise, choice })
    .catch(() => null);
  const specs = (variant.specs ?? {}) as Record<string, unknown>;
  const pt = variant.transmissionRef?.powertrain;
  const out = computeInsurance({
    vehicle: {
      variantId: variant.id,
      type: variant.model.type,
      fuel: variant.fuel,
      cc: (Number(specs.engineCc) || null) ?? pt?.engineCc ?? null,
      kw: (Number(specs.motorKw) || null) ?? pt?.motorKw ?? null,
    },
    stateCode: b.state_code,
    exShowroomPaise: ex.pricePaise,
    choice,
    data: { ...ds.insurance, quote },
    date: new Date(),
  });
  if (!out.ok) return json({ status: "UNAVAILABLE", reason: out.reason, provider: insuranceProvider.name });
  return json({
    status: quote ? "QUOTE" : "ESTIMATE",
    label: out.label,
    provider: insuranceProvider.name,
    total_paise: out.line.amountPaise,
    idv_paise: out.line.basePaise,
    details: out.line.details?.map((d) => ({ label: d.label, amount_paise: d.amountPaise })) ?? [],
    unavailable_addons: out.unavailableAddons,
    is_sample: out.isSample,
  });
}
