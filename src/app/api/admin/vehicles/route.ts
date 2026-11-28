import { NextRequest, NextResponse } from "next/server";
import { revalidateCatalog } from "@/lib/catalog";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import type { ModelStatus } from "@prisma/client";

const CreateModelSchema = z.object({
  brandId: z.string().min(1),
  type: z.enum(["CAR", "BIKE"]),
  name: z.string().min(2),
  bodyType: z.string().min(2),
  segment: z.string().min(2),
  status: z.enum(["RUMOURED", "UPCOMING", "LAUNCHED", "DISCONTINUED"]).default("LAUNCHED"),
  summary: z.string().min(10),
  exShowroomPrice: z.number().int().positive(),
  fuel: z.string().min(2),
  transmission: z.string().min(2),
  colourName: z.string().default("Signature Cobalt"),
  colourHex: z.string().default("#1F3FD1"),
  imageUrl: z.string().url(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "DATA_ENTRY"]);
    const body = await req.json();
    const parsed = CreateModelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid input" }, { status: 400 });
    }

    const d = parsed.data;
    const slug = slugify(d.name);
    const brand = await prisma.brand.findUnique({ where: { id: d.brandId } });
    if (!brand) return NextResponse.json({ error: "Brand not found" }, { status: 404 });

    const model = await prisma.model.create({
      data: {
        brandId: d.brandId,
        type: d.type,
        name: d.name,
        slug,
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
        colours: {
          create: { name: d.colourName, hex: d.colourHex, imageUrl: d.imageUrl, priceDelta: 0 },
        },
        media: {
          create: { kind: "EXTERIOR", url: d.imageUrl, alt: `${brand.name} ${d.name}`, order: 1 },
        },
        faqs: {
          create: {
            question: `What is the price of ${brand.name} ${d.name}?`,
            answer: `Ex-showroom starts at ₹${(d.exShowroomPrice / 100000).toFixed(2)} Lakh.`,
            order: 1,
          },
        },
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "CREATE",
        entity: "Model",
        entityId: model.id,
        diff: { name: model.name, price: d.exShowroomPrice },
      },
    });

    revalidateCatalog("models");
    revalidatePath("/");
    revalidatePath("/new-cars");
    revalidatePath("/new-bikes");
    revalidatePath(`/${brand.slug}-${d.type === "CAR" ? "cars" : "bikes"}`);

    return NextResponse.json({ ok: true, model });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "DATA_ENTRY"]);
    const body = await req.json();
    const updates = Array.isArray(body.updates) ? body.updates : [];

    let count = 0;
    for (const u of updates) {
      if (!u.variantId || typeof u.newPrice !== "number") continue;
      const existing = await prisma.variant.findUnique({ where: { id: u.variantId } });
      if (!existing || existing.exShowroomPrice === u.newPrice) continue;

      await prisma.variant.update({
        where: { id: existing.id },
        data: { exShowroomPrice: u.newPrice },
      });
      await prisma.priceHistory.create({
        data: {
          variantId: existing.id,
          oldPrice: existing.exShowroomPrice,
          newPrice: u.newPrice,
          changedBy: session.email,
        },
      });
      count++;
    }

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "BULK_PRICE_UPDATE",
        entity: "Variant",
        entityId: "bulk",
        diff: { updatedCount: count },
      },
    });

    revalidateCatalog("models");
    revalidatePath("/");
    revalidatePath("/new-cars");
    revalidatePath("/new-bikes");

    return NextResponse.json({ ok: true, updatedCount: count });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "DATA_ENTRY"]);
    const body = await req.json();
    const { id, name, bodyType, segment, status, summary, exShowroomPrice } = body;
    if (!id) return NextResponse.json({ error: "Model id required" }, { status: 400 });

    const model = await prisma.model.update({
      where: { id },
      data: {
        ...(typeof name === "string" ? { name } : {}),
        ...(typeof bodyType === "string" ? { bodyType } : {}),
        ...(typeof segment === "string" ? { segment } : {}),
        ...(typeof status === "string" ? { status: status as ModelStatus } : {}),
        ...(typeof summary === "string" ? { summary } : {}),
      },
    });

    if (typeof exShowroomPrice === "number" && exShowroomPrice > 0) {
      const baseVariant = await prisma.variant.findFirst({
        where: { modelId: id },
        orderBy: { exShowroomPrice: "asc" },
      });
      if (baseVariant) {
        await prisma.variant.update({
          where: { id: baseVariant.id },
          data: { exShowroomPrice },
        });
      }
    }

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "UPDATE",
        entity: "Model",
        entityId: model.id,
        diff: { name, status, exShowroomPrice },
      },
    });

    revalidatePath("/");
    revalidatePath("/new-cars");
    revalidatePath("/new-bikes");
    return NextResponse.json({ ok: true, model });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN"]);
    const id = req.nextUrl.searchParams.get("id");
    const sampleOnly = req.nextUrl.searchParams.get("sampleOnly") === "true";

    if (sampleOnly) {
      const res = await prisma.model.updateMany({
        where: { isSample: true, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      await prisma.auditLog.create({
        data: { userId: session.userId, action: "DELETE_ALL_SAMPLES", entity: "Model", entityId: "samples", diff: { count: res.count } },
      });
      revalidateCatalog("models"); // deleted models must leave the cached catalogue now, not in 5 minutes
      revalidatePath("/");
      revalidatePath("/new-cars");
      revalidatePath("/new-bikes");
      return NextResponse.json({ ok: true, count: res.count });
    }

    if (!id) return NextResponse.json({ error: "Model id required" }, { status: 400 });

    await prisma.model.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    await prisma.auditLog.create({
      data: { userId: session.userId, action: "DELETE", entity: "Model", entityId: id },
    });

    revalidateCatalog("models"); // deleted models must leave the cached catalogue now, not in 5 minutes
    revalidatePath("/");
    revalidatePath("/new-cars");
    revalidatePath("/new-bikes");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}

