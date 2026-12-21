import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ModelStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requirePermission, requireStaffSession } from "@/lib/rbac";
import { revalidateCatalog } from "@/lib/catalog";
import { refreshPriceText } from "@/lib/price-text";
import { HttpError, errorResponse } from "@/lib/http-error";
import { imageRef } from "@/lib/validation";
import { getBrandUrl, slugify } from "@/lib/utils";
import { bustPricing } from "@/modules/pricing/server/admin";
import { setAllIndiaExShowroom } from "@/modules/pricing/server/ex-showroom";
import { pruneDiscontinuedModel } from "@/modules/catalog/discontinue";

const MODEL_STATUSES = ["DRAFT", "RUMOURED", "UPCOMING", "LAUNCHED", "DISCONTINUED", "ARCHIVED"] as const;

const CreateModelSchema = z.object({
  brandId: z.string().min(1),
  type: z.enum(["CAR", "BIKE", "TRUCK", "AUTO", "BUS"]),
  name: z.string().trim().min(2),
  bodyType: z.string().trim().min(2),
  segment: z.string().trim().min(2),
  status: z.enum(MODEL_STATUSES).default("DRAFT"),
  summary: z.string().trim().min(10),
  exShowroomPrice: z.number().int().positive(),
  fuel: z.string().trim().min(2),
  transmission: z.string().trim().min(2),
  colourName: z.string().default("Signature Cobalt"),
  colourHex: z.string().default("#1F3FD1"),
  imageUrl: imageRef,
});

const QuickEditSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).optional(),
  bodyType: z.string().trim().min(2).optional(),
  segment: z.string().trim().min(2).optional(),
  status: z.enum(MODEL_STATUSES).optional(),
  summary: z.string().trim().optional(),
  exShowroomPrice: z.number().int().min(0).optional(),
});

const BulkPriceSchema = z.object({
  dryRun: z.boolean().default(false),
  updates: z
    .array(z.object({ variantId: z.string().min(1), newPrice: z.number().int().positive() }))
    .max(5000, "Upload at most 5000 rows at a time"),
});

const LISTING_PATHS = [
  "/",
  "/new-cars",
  "/new-bikes",
  "/new-trucks",
  "/new-autos",
  "/new-buses",
  "/upcoming-cars",
  "/upcoming-bikes",
  "/upcoming-trucks",
  "/upcoming-autos",
  "/electric",
  "/scooters",
  "/just-launched",
];

/** Model edits show everywhere the cached catalogue is read (cards, model pages, search, compare). */
function refreshModel(model?: { slug: string; type: string; brand: { slug: string } }) {
  revalidateCatalog("models");
  for (const p of LISTING_PATHS) revalidatePath(p);
  if (model) {
    const modelType = model.type === "CAR" || model.type === "TRUCK" || model.type === "AUTO" || model.type === "BUS" ? model.type : "BIKE";
    const seg = getBrandUrl(modelType, model.brand.slug);
    revalidatePath(seg);
    revalidatePath(`${seg}/${model.slug}`);
  }
}

/** GET — every live variant with its current ex-showroom price (for the bulk price sheet download). */
export async function GET() {
  try {
    await requirePermission("vehicles.view");
    const variants = await prisma.variant.findMany({
      where: { model: { deletedAt: null } },
      orderBy: [{ model: { brand: { name: "asc" } } }, { model: { name: "asc" } }, { exShowroomPrice: "asc" }],
      select: { id: true, name: true, exShowroomPrice: true, model: { select: { name: true, brand: { select: { name: true } } } } },
    });
    return NextResponse.json({
      variants: variants.map((v) => ({ variantId: v.id, label: `${v.model.brand.name} ${v.model.name} - ${v.name}`, exShowroomPrice: v.exShowroomPrice })),
    });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Changing whether a model is live (status) needs the publish permission on top of edit. */
async function requireEditOrPublish(statusChange: boolean) {
  const ctx = await requireStaffSession();
  if (!ctx.permissions.has("vehicles.edit")) throw new HttpError(403, 'Forbidden: you need the "Create & Edit Vehicles" permission (vehicles.edit).');
  if (statusChange && !ctx.permissions.has("vehicles.publish")) {
    throw new HttpError(403, 'Forbidden: changing a model\'s status needs the "Publish Vehicles" permission (vehicles.publish). Save it as DRAFT instead.');
  }
  return ctx.session;
}

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = CreateModelSchema.safeParse(raw);
    const session = await requireEditOrPublish(parsed.success ? parsed.data.status !== "DRAFT" : false);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }

    const d = parsed.data;
    const brand = await prisma.brand.findUnique({ where: { id: d.brandId } });
    if (!brand) return NextResponse.json({ error: "Brand not found" }, { status: 404 });

    const model = await prisma.$transaction(async (tx) => {
      const created = await tx.model.create({
        data: {
          brandId: d.brandId,
          type: d.type,
          name: d.name,
          slug: slugify(d.name),
          bodyType: d.bodyType,
          segment: d.segment,
          status: d.status,
          launchDate: new Date(),
          popularity: 85,
          expertScore: 8.5,
          expertScores: { design: 8.5, performance: 8.5, comfort: 8.5, mileage: 8.5, value: 8.5 },
          summary: d.summary,
          pros: ["Fresh launch with competitive pricing", "Strong feature list"],
          cons: ["New to market"],
          isSample: false,
          dataSource: "Admin CMS",
          variants: {
            create: {
              name: "Standard",
              fuel: d.fuel,
              transmission: d.transmission,
              exShowroomPrice: d.exShowroomPrice,
              isBase: true,
              isTop: true,
              specs: { engineCc: d.type === "CAR" ? 1199 : 349, powerBhp: d.type === "CAR" ? 115 : 25, mileageArai: 18 },
              features: { abs: true, ledHeadlamps: true },
            },
          },
          colours: { create: { name: d.colourName, hex: d.colourHex, imageUrl: d.imageUrl, priceDelta: 0 } },
          media: { create: { kind: "EXTERIOR", url: d.imageUrl, alt: `${brand.name} ${d.name}`, order: 1 } },
          faqs: {
            create: {
              question: `What is the price of ${brand.name} ${d.name}?`,
              answer: `Ex-showroom starts at ₹${(d.exShowroomPrice / 100000).toFixed(2)} Lakh.`,
              order: 1,
            },
          },
        },
        include: { variants: { select: { id: true } } },
      });
      for (const v of created.variants) {
        await setAllIndiaExShowroom(tx, { variantId: v.id, rupees: d.exShowroomPrice, source: "Admin CMS", updatedBy: session.email });
      }
      return created;
    });

    await prisma.auditLog.create({
      data: { userId: session.userId, action: "CREATE", entity: "Model", entityId: model.id, diff: { name: model.name, price: d.exShowroomPrice } },
    });

    bustPricing();
    refreshModel({ slug: model.slug, type: model.type, brand: { slug: brand.slug } });
    return NextResponse.json({ ok: true, model });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Bulk ex-showroom price update from the XLSX upload. `dryRun` returns the diff for review without saving. */
export async function PATCH(req: NextRequest) {
  try {
    const session = await requirePermission("vehicles.edit");
    const parsed = BulkPriceSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid price file" }, { status: 400 });
    const { dryRun, updates } = parsed.data;

    const ids = Array.from(new Set(updates.map((u) => u.variantId)));
    const variants = await prisma.variant.findMany({
      where: { id: { in: ids }, model: { deletedAt: null } },
      select: { id: true, modelId: true, name: true, exShowroomPrice: true, model: { select: { name: true, brand: { select: { name: true } } } } },
    });
    const byId = new Map(variants.map((v) => [v.id, v]));
    const diffs = updates
      .filter((u) => byId.has(u.variantId) && byId.get(u.variantId)!.exShowroomPrice !== u.newPrice)
      .map((u) => {
        const v = byId.get(u.variantId)!;
        return { variantId: v.id, label: `${v.model.brand.name} ${v.model.name} - ${v.name}`, oldPrice: v.exShowroomPrice, newPrice: u.newPrice };
      });
    const unknown = ids.filter((id) => !byId.has(id));

    if (dryRun) return NextResponse.json({ ok: true, diffs, unknown, unchanged: updates.length - diffs.length - unknown.length });

    for (const d of diffs) {
      await prisma.$transaction(async (tx) => {
        await tx.variant.update({ where: { id: d.variantId }, data: { exShowroomPrice: d.newPrice } });
        await tx.priceHistory.create({ data: { variantId: d.variantId, oldPrice: d.oldPrice, newPrice: d.newPrice, changedBy: session.email } });
        await setAllIndiaExShowroom(tx, { variantId: d.variantId, rupees: d.newPrice, source: "Admin bulk price upload", updatedBy: session.email });
      });
    }
    for (const modelId of new Set(diffs.map((d) => byId.get(d.variantId)!.modelId))) await refreshPriceText(prisma, modelId);

    await prisma.auditLog.create({
      data: { userId: session.userId, action: "BULK_PRICE_UPDATE", entity: "Variant", entityId: "bulk", diff: { updatedCount: diffs.length, unknown: unknown.length } },
    });

    bustPricing();
    refreshModel();
    return NextResponse.json({ ok: true, updatedCount: diffs.length, unknown });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Quick edit from the Cars / Bikes table. */
export async function PUT(req: NextRequest) {
  try {
    const parsed = QuickEditSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    const { id, name, bodyType, segment, status, summary, exShowroomPrice } = parsed.data;

    const current = await prisma.model.findUnique({ where: { id }, select: { status: true, deletedAt: true } });
    if (!current || current.deletedAt) return NextResponse.json({ error: "Model not found" }, { status: 404 });
    const statusChange = status !== undefined && status !== current.status;
    const session = await requireEditOrPublish(statusChange);

    const model = await prisma.model.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(bodyType !== undefined ? { bodyType } : {}),
        ...(segment !== undefined ? { segment } : {}),
        ...(status !== undefined ? { status: status as ModelStatus } : {}),
        ...(summary !== undefined ? { summary } : {}),
      },
      include: { brand: { select: { slug: true } } },
    });

    // A discontinued model keeps one photo and its variants (last price + specs); the rest is removed.
    if (statusChange && model.status === "DISCONTINUED") {
      await prisma.$transaction((tx) => pruneDiscontinuedModel(tx, model.id));
    }

    let priceChanged = false;
    if (typeof exShowroomPrice === "number" && exShowroomPrice > 0) {
      const baseVariant = await prisma.variant.findFirst({ where: { modelId: id, status: "PUBLISHED" }, orderBy: { exShowroomPrice: "asc" } });
      if (baseVariant && baseVariant.exShowroomPrice !== exShowroomPrice) {
        await prisma.$transaction(async (tx) => {
          await tx.variant.update({ where: { id: baseVariant.id }, data: { exShowroomPrice } });
          await tx.priceHistory.create({ data: { variantId: baseVariant.id, oldPrice: baseVariant.exShowroomPrice, newPrice: exShowroomPrice, changedBy: session.email } });
          await setAllIndiaExShowroom(tx, { variantId: baseVariant.id, rupees: exShowroomPrice, source: "Admin quick edit", updatedBy: session.email });
          await refreshPriceText(tx, id);
        });
        priceChanged = true;
      }
    }

    await prisma.auditLog.create({
      data: { userId: session.userId, action: "UPDATE", entity: "Model", entityId: model.id, diff: { name, status, exShowroomPrice: priceChanged ? exShowroomPrice : undefined } },
    });

    if (priceChanged) bustPricing();
    refreshModel(model);
    return NextResponse.json({ ok: true, model });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Soft delete (removes from the live site), so it needs the publish permission. */
export async function DELETE(req: NextRequest) {
  try {
    const session = await requirePermission("vehicles.publish");
    const id = req.nextUrl.searchParams.get("id");
    const sampleOnly = req.nextUrl.searchParams.get("sampleOnly") === "true";

    if (sampleOnly) {
      const res = await prisma.model.updateMany({ where: { isSample: true, deletedAt: null }, data: { deletedAt: new Date() } });
      await prisma.auditLog.create({
        data: { userId: session.userId, action: "DELETE_ALL_SAMPLES", entity: "Model", entityId: "samples", diff: { count: res.count } },
      });
      refreshModel();
      return NextResponse.json({ ok: true, count: res.count });
    }

    if (!id) return NextResponse.json({ error: "Model id required" }, { status: 400 });

    const model = await prisma.model.update({
      where: { id },
      data: { deletedAt: new Date() },
      include: { brand: { select: { slug: true } } },
    });
    await prisma.auditLog.create({
      data: { userId: session.userId, action: "DELETE", entity: "Model", entityId: id },
    });

    refreshModel(model);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
