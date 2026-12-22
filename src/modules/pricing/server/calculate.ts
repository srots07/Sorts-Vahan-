import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getPricingDataset, quoteWithDataset, resolveExShowroom } from "./data";
import { hashKey, kv } from "./http";
import { noInsuranceProvider, type InsuranceQuoteProvider } from "../insurance";
import type { CalculationResult } from "../types";
import { kwFromBhp } from "../specs";

/** Request body for POST /api/v1/pricing/on-road/calculate. */
export const CalculateSchema = z.object({
  vehicle_variant_id: z.string().min(1).max(64),
  colour_id: z.string().max(64).optional(),
  registration_location: z.object({
    state_code: z.string().regex(/^[A-Z]{2}$/),
    city_id: z.string().max(64).optional(),
    pin: z.string().regex(/^\d{6}$/).optional(),
    rto_code: z.string().regex(/^[A-Z]{2}\d{1,3}[A-Z]?$/).optional(),
  }),
  usage: z.enum(["PRIVATE", "COMMERCIAL"]).default("PRIVATE"),
  buyer_type: z.enum(["INDIVIDUAL", "COMPANY"]).default("INDIVIDUAL"),
  registration_type: z.enum(["STATE", "BH"]).default("STATE"),
  insurance: z
    .object({
      type: z.enum(["COMPREHENSIVE", "THIRD_PARTY"]).default("COMPREHENSIVE"),
      addons: z.array(z.enum(["ZERO_DEP", "ENGINE_PROTECT", "RSA", "PA_COVER"])).max(4).default([]),
    })
    .default({ type: "COMPREHENSIVE", addons: [] }),
  accessories: z.array(z.string().max(64)).max(30).default([]),
  apply_offers: z.boolean().default(true),
  offer_flags: z.object({ exchange: z.boolean().optional(), scrappage: z.boolean().optional() }).default({}),
  is_financed: z.boolean().default(false),
  /** Store a price-history snapshot (opt-in; default off to avoid write amplification). */
  snapshot: z.boolean().default(false),
  /** Signed-in customers: also save this quote to their account (Account → Price calculations). */
  save_to_account: z.boolean().default(false),
});
export type CalculateRequest = z.infer<typeof CalculateSchema>;

export type CalculateResponse = {
  status: "ESTIMATE" | "DEALER_CONFIRMED" | "INCOMPLETE";
  missing: string[];
  errors: string[];
  lines: Array<{
    component: string;
    label: string;
    amount_paise: number;
    base_paise: number | null;
    rate: number | null;
    rule_id: string | null;
    source_title: string | null;
    source_url: string | null;
    effective_from: string | null;
    status: "SAMPLE" | "OK";
    refundable?: boolean;
    details?: Array<{ label: string; amount_paise: number }>;
  }>;
  subtotal_paise: number;
  discounts_paise: number;
  total_paise: number | null;
  tcs_paise: number;
  uses_sample_data: boolean;
  insurance_label: string | null;
  unavailable_addons: string[];
  ineligible_offers: Array<{ id: string; title: string; reason: string }>;
  vehicle: { variant_id: string; model_id: string; name: string; variant: string; type: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS"; fuel: string; transmission: string; image: string | null };
  location: { state_code: string; state_name: string; rto_code: string | null; rto_name: string | null; pin: string | null };
  model_variants: Array<{ id: string; name: string; fuel: string; transmission: string }>;
  model_colours: Array<{ id: string; name: string; hex: string; hex2: string | null; price_delta_paise: number }>;
  selected_colour_id: string | null;
  available_accessories: Array<{ id: string; name: string; price_paise: number; selected: boolean }>;
  dealer_confirmed: { total_paise: number; calculated_at: string } | null;
  calculated_at: string;
  snapshot_id: string | null;
  rules_version: string;
  saved_to_account?: boolean;
};

const toResponseLines = (r: CalculationResult): CalculateResponse["lines"] =>
  r.lines.map((l) => ({
    component: l.component,
    label: l.label,
    amount_paise: l.amountPaise,
    base_paise: l.basePaise,
    rate: l.rate,
    rule_id: l.ruleId,
    source_title: l.sourceTitle,
    source_url: l.sourceUrl,
    effective_from: l.effectiveFrom,
    status: l.isSample ? "SAMPLE" : "OK",
    ...(l.refundable ? { refundable: true } : {}),
    ...(l.details ? { details: l.details.map((d) => ({ label: d.label, amount_paise: d.amountPaise })) } : {}),
  }));

export class CalculateError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/** True only when the user hasn't customized options away from the baseline dealer quotation. */
export function isBaselineQuoteRequest(req: CalculateRequest, colourDeltaPaise: number): boolean {
  return (
    req.usage === "PRIVATE" &&
    req.buyer_type === "INDIVIDUAL" &&
    (req.registration_type ?? "STATE") === "STATE" &&
    !req.is_financed &&
    req.insurance.type === "COMPREHENSIVE" &&
    req.insurance.addons.length === 0 &&
    req.accessories.length === 0 &&
    !req.offer_flags.exchange &&
    !req.offer_flags.scrappage &&
    colourDeltaPaise === 0
  );
}

/** Insurance provider seam: plug a licensed broker/aggregator in here. */
export const insuranceProvider: InsuranceQuoteProvider = noInsuranceProvider;

/**
 * @param actor     signed-in user id (null for visitors)
 * @param allowDraft staff may price models that are not published yet
 */
export async function calculateForRequest(
  req: CalculateRequest,
  actor: string | null = null,
  opts: { allowDraft?: boolean } = {},
): Promise<CalculateResponse> {
  const response = await computeForRequest(req, actor, opts.allowDraft ?? false);
  if (!req.save_to_account || !actor) return response;

  // Saved quotes belong to the customer, so they get their own snapshot row (never the shared cached one).
  const snap = await prisma.onroadPriceSnapshot.create({
    data: {
      variantId: response.vehicle.variant_id,
      stateCode: response.location.state_code,
      rtoCode: response.location.rto_code,
      inputs: req,
      lines: response.lines,
      totalPaise: response.total_paise === null ? null : BigInt(response.total_paise),
      ruleIds: response.lines.map((l) => l.rule_id).filter((id): id is string => Boolean(id)),
      status: "ESTIMATE",
      createdBy: actor,
      userId: actor,
    },
  });
  return { ...response, snapshot_id: snap.id, saved_to_account: true };
}

async function computeForRequest(req: CalculateRequest, actor: string | null, allowDraft: boolean): Promise<CalculateResponse> {
  const ds = await getPricingDataset();

  const variant = await prisma.variant.findUnique({
    where: { id: req.vehicle_variant_id },
    include: {
      transmissionRef: { select: { powertrain: { select: { engineCc: true, motorKw: true } } } },
      model: { select: { id: true, name: true, type: true, bodyType: true, seating: true, status: true, deletedAt: true, brand: { select: { name: true } }, media: { select: { url: true }, orderBy: { order: "asc" }, take: 1 } } },
    },
  });
  // Unpublished (DRAFT) models and variants are not priced for the public, even by direct API call.
  if (!variant || variant.model.deletedAt || (!allowDraft && (variant.model.status === "DRAFT" || variant.status !== "PUBLISHED"))) throw new CalculateError("Variant not found", 404);
  // The variant's updatedAt is part of the key: editing its fuel, GST rate or specs (e.g. motor kW) must not
  // keep serving a quote computed from the old values for the rest of the 24 h TTL.
  const cacheKey = `onroad:${hashKey({ ...req, save_to_account: false, allowDraft }, ds.version, variant.updatedAt.getTime())}`;
  const cached = await kv().get(cacheKey).catch(() => null);
  if (cached) return JSON.parse(cached) as CalculateResponse;

  const loc = req.registration_location;
  const state = await prisma.state.findUnique({ where: { code: loc.state_code } });
  if (!state) throw new CalculateError("Unknown state code", 400);
  const rtoRow = loc.rto_code ? await prisma.rtoOffice.findUnique({ where: { code: loc.rto_code } }) : null;
  if (loc.rto_code && (!rtoRow || rtoRow.stateCode !== loc.state_code)) throw new CalculateError("RTO does not belong to the selected state", 400);
  const [modelVariants, modelColours, allAccessories, cityRow] = await Promise.all([
    prisma.variant.findMany({ where: { modelId: variant.model.id, ...(allowDraft ? {} : { status: "PUBLISHED" as const }) }, orderBy: { exShowroomPrice: "asc" }, select: { id: true, name: true, fuel: true, transmission: true } }),
    prisma.colour.findMany({ where: { modelId: variant.model.id }, orderBy: { name: "asc" }, select: { id: true, name: true, hex: true, hex2: true, priceDelta: true } }),
    prisma.accessory.findMany({ where: { variantId: variant.id }, orderBy: { name: "asc" } }),
    loc.city_id ? prisma.city.findUnique({ where: { id: loc.city_id }, select: { slug: true } }) : Promise.resolve(null),
  ]);

  const specs = (variant.specs ?? {}) as Record<string, unknown>;
  const selectedColour = req.colour_id ? modelColours.find((c) => c.id === req.colour_id) ?? null : null;
  const colourDeltaPaise = selectedColour ? selectedColour.priceDelta * 100 : 0;
  const accessories = allAccessories.filter((a) => req.accessories.includes(a.id)).map((a) => ({ id: a.id, name: a.name, pricePaise: Number(a.pricePaise) }));

  const now = new Date();
  const ex = resolveExShowroom(ds, variant.id, loc.state_code, now, variant.exShowroomPrice, loc.city_id ?? null);
  const effectiveExShowroomPaise = ex ? Math.max(0, ex.pricePaise + colourDeltaPaise) : 0;
  const stored = await prisma.insuranceQuote.findFirst({
    where: { variantId: variant.id, stateCode: loc.state_code, validUntil: { gt: now }, ...(loc.rto_code ? { OR: [{ rtoCode: loc.rto_code }, { rtoCode: null }] } : {}) },
    orderBy: { createdAt: "desc" },
  });
  const providerQuote =
    stored === null && ex
      ? await insuranceProvider
          .getQuote({ variantId: variant.id, stateCode: loc.state_code, rtoCode: loc.rto_code ?? null, exShowroomPaise: effectiveExShowroomPaise, choice: req.insurance })
          .catch(() => null)
      : null;
  const quote = stored
    ? {
        insurer: stored.insurer,
        idvPaise: Number(stored.idvPaise),
        odPaise: Number(stored.odPaise),
        tpPaise: Number(stored.tpPaise),
        paCoverPaise: Number(stored.paCoverPaise),
        addonsPaise: stored.addons as Record<string, number>,
        gstPaise: Number(stored.gstPaise),
        totalPaise: Number(stored.totalPaise),
        validUntil: stored.validUntil,
      }
    : providerQuote;

  const pt = variant.transmissionRef?.powertrain;
  const result = quoteWithDataset(ds, {
    vehicle: {
      variantId: variant.id,
      type: variant.model.type,
      fuel: variant.fuel,
      transmission: variant.transmission,
      cc: (Number(specs.engineCc) || null) ?? pt?.engineCc ?? null,
      kw: (Number(specs.motorKw) || null) ?? pt?.motorKw ?? kwFromBhp(specs, variant.fuel),
      seating: (Number(specs.seating) || null) ?? variant.model.seating ?? null,
      weightKg: Number(specs.kerbWeightKg) || null,
      gvwKg: Number(specs.gvwKg) || null,
      lengthMm: Number(specs.lengthMm) || null,
      bodyType: variant.model.bodyType,
      gstRatePct: Number(specs.gstRatePct) || null,
    },
    modelId: variant.model.id,
    exShowroomFallbackRupees: variant.exShowroomPrice,
    exShowroomDeltaPaise: colourDeltaPaise,
    exShowroomDeltaLabel: selectedColour?.name ?? null,
    stateCode: loc.state_code,
    rtoCode: loc.rto_code ?? null,
    cityId: loc.city_id ?? null,
    citySlug: cityRow?.slug ?? null,
    usage: req.usage,
    buyerType: req.buyer_type,
    registrationType: req.registration_type,
    isFinanced: req.is_financed,
    insurance: req.insurance,
    accessories,
    applyOffers: req.apply_offers,
    offerFlags: req.offer_flags,
    date: now,
    insuranceQuote: quote,
  });
  if (!result) throw new CalculateError("No ex-showroom price for this variant", 404);

  // A dealer-confirmed price for the same variant + RTO (entered in admin) overrides the badge.
  const confirmed = loc.rto_code
    ? await prisma.onroadPriceSnapshot.findFirst({
        where: { variantId: variant.id, rtoCode: loc.rto_code, status: "DEALER_CONFIRMED", calculatedAt: { gte: new Date(now.getTime() - 30 * 86_400_000) } },
        orderBy: { calculatedAt: "desc" },
      })
    : null;

  let snapshotId: string | null = null;
  if (req.snapshot) {
    const snap = await prisma.onroadPriceSnapshot.create({
      data: {
        variantId: variant.id,
        stateCode: loc.state_code,
        rtoCode: loc.rto_code ?? null,
        inputs: req,
        lines: toResponseLines(result),
        totalPaise: result.totalPaise === null ? null : BigInt(result.totalPaise),
        ruleIds: result.ruleIds,
        status: "ESTIMATE",
        createdBy: actor,
      },
    });
    snapshotId = snap.id;
  }

  const confirmedLines = confirmed ? (confirmed.lines as CalculateResponse["lines"]) : null;
  const applyConfirmed = Boolean(confirmed && confirmed.totalPaise != null && confirmedLines && isBaselineQuoteRequest(req, colourDeltaPaise));
  const activeLines = applyConfirmed ? confirmedLines! : toResponseLines(result);
  const confirmedDiscountsPaise = applyConfirmed ? activeLines.filter((l) => l.amount_paise < 0).reduce((s, l) => s + -l.amount_paise, 0) : result.discountsPaise;
  const confirmedSubtotalPaise = applyConfirmed ? activeLines.filter((l) => l.amount_paise >= 0).reduce((s, l) => s + l.amount_paise, 0) : result.subtotalPaise;
  const confirmedTcsPaise = applyConfirmed ? activeLines.find((l) => l.component === "TCS")?.amount_paise ?? 0 : result.tcsPaise;

  const response: CalculateResponse = {
    status: applyConfirmed ? "DEALER_CONFIRMED" : result.status,
    missing: applyConfirmed ? [] : result.missing,
    errors: result.errors,
    lines: activeLines,
    subtotal_paise: confirmedSubtotalPaise,
    discounts_paise: confirmedDiscountsPaise,
    total_paise: applyConfirmed ? Number(confirmed!.totalPaise) : result.totalPaise,
    tcs_paise: confirmedTcsPaise,
    uses_sample_data: applyConfirmed ? false : result.usesSampleData,
    insurance_label: result.insuranceLabel,
    unavailable_addons: result.unavailableAddons,
    ineligible_offers: result.ineligibleOffers,
    vehicle: {
      variant_id: variant.id,
      model_id: variant.model.id,
      name: `${variant.model.brand.name} ${variant.model.name}`,
      variant: variant.name,
      type: variant.model.type,
      fuel: variant.fuel,
      transmission: variant.transmission,
      image: variant.model.media[0]?.url ?? null,
    },
    location: { state_code: loc.state_code, state_name: state.name, rto_code: loc.rto_code ?? null, rto_name: rtoRow?.name ?? null, pin: loc.pin ?? null },
    model_variants: modelVariants,
    model_colours: modelColours.map((c) => ({ id: c.id, name: c.name, hex: c.hex, hex2: c.hex2, price_delta_paise: c.priceDelta * 100 })),
    selected_colour_id: selectedColour?.id ?? null,
    available_accessories: allAccessories.map((a) => ({ id: a.id, name: a.name, price_paise: Number(a.pricePaise), selected: req.accessories.includes(a.id) })),
    dealer_confirmed: confirmed?.totalPaise != null ? { total_paise: Number(confirmed.totalPaise), calculated_at: confirmed.calculatedAt.toISOString() } : null,
    calculated_at: now.toISOString(),
    snapshot_id: snapshotId,
    rules_version: ds.version,
  };
  await kv().set(cacheKey, JSON.stringify(response), 24 * 3600).catch(() => {});
  return response;
}
