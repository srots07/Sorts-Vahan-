import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { ensureFeatureCatalog } from "@/modules/catalog/feature-catalog";
import { FullVehicleWizardSchema } from "@/modules/catalog/schemas";
import { PRICING_TAG } from "@/modules/pricing/server/data";

export async function GET(req: NextRequest) {
  try {
    await requireRole(["SUPER_ADMIN", "ADMIN", "DATA_ENTRY", "EDITOR"]);
    const id = req.nextUrl.searchParams.get("id");
    const featureCatalog = await ensureFeatureCatalog();

    if (!id) {
      return NextResponse.json({ featureCatalog });
    }

    const model = await prisma.model.findUnique({
      where: { id },
      include: {
        brand: true,
        powertrains: { include: { transmissions: true } },
        variants: {
          orderBy: { trimRank: "asc" },
          include: { featureValues: true },
        },
        safetyRating: true,
        colours: true,
        media: { orderBy: { order: "asc" } },
        faqs: { orderBy: { order: "asc" } },
      },
    });

    if (!model) {
      return NextResponse.json({ error: "Model not found" }, { status: 404 });
    }

    return NextResponse.json({ featureCatalog, model });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Unauthorized" }, { status: 403 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "DATA_ENTRY"]);
    const raw = await req.json();
    const parsed = FullVehicleWizardSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Validation failed",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    await ensureFeatureCatalog();

    const brand = await prisma.brand.findUnique({ where: { id: d.brandId } });
    if (!brand) return NextResponse.json({ error: "Brand not found" }, { status: 404 });

    const saved = await prisma.$transaction(async (tx) => {
      // Create or update Model
      const modelData = {
        type: d.type,
        brandId: d.brandId,
        name: d.name,
        slug: d.slug,
        bodyType: d.bodyType,
        segment: d.segment,
        status: d.status,
        modelYear: d.modelYear ?? null,
        generation: d.generation ?? null,
        launchDate: d.launchDate ? new Date(d.launchDate) : new Date(),
        expectedPriceMin: d.expectedPriceMin ?? null,
        expectedPriceMax: d.expectedPriceMax ?? null,
        showroomChannel: d.showroomChannel ?? null,
        seating: d.seating ?? null,
        summary: d.summary,
        description: d.description ?? null,
        heroFeatured: d.heroFeatured,
        dimensions: d.dimensions as object,
        chassis: d.chassis as object,
        pros: d.pros,
        cons: d.cons,
        verdict: d.verdict ?? null,
        expertScore: d.expertScore ?? null,
        expertScores: d.expertScores as object,
        brochureUrl: d.brochureUrl ?? null,
        seoTitle: d.seoTitle ?? null,
        seoDesc: d.seoDesc ?? null,
        seoKeywords: d.seoKeywords,
        dataSource: d.dataSource ?? "Admin CMS",
        lastVerifiedAt: new Date(),
        isSample: false,
      };

      const model = d.id
        ? await tx.model.update({ where: { id: d.id }, data: modelData })
        : await tx.model.create({ data: { ...modelData, popularity: 80 } });

      if (d.id) {
        // Clear child collections for clean replace on full wizard save
        await tx.powertrain.deleteMany({ where: { modelId: model.id } });
        await tx.variant.deleteMany({ where: { modelId: model.id } });
        await tx.colour.deleteMany({ where: { modelId: model.id } });
        await tx.media.deleteMany({ where: { modelId: model.id } });
        await tx.fAQ.deleteMany({ where: { modelId: model.id } });
      }

      // Powertrains & Transmissions
      const transmissionIds: string[][] = [];
      for (const pt of d.powertrains) {
        const createdPt = await tx.powertrain.create({
          data: {
            modelId: model.id,
            fuel: pt.fuel,
            engineName: pt.engineName,
            engineCc: pt.engineCc ?? null,
            cylinders: pt.cylinders ?? null,
            powerBhp: pt.powerBhp ?? null,
            powerRpm: pt.powerRpm ?? null,
            torqueNm: pt.torqueNm ?? null,
            torqueRpm: pt.torqueRpm ?? null,
            emissionNorm: pt.emissionNorm ?? null,
            turbo: pt.turbo,
            idleStartStop: pt.idleStartStop,
            batteryKwh: pt.batteryKwh ?? null,
            motorKw: pt.motorKw ?? null,
            rangeKmClaimed: pt.rangeKmClaimed ?? null,
            chargeAcHours: pt.chargeAcHours ?? null,
            chargeDcMins: pt.chargeDcMins ?? null,
            chargerType: pt.chargerType ?? null,
            cngTankLitresWaterEq: pt.cngTankLitresWaterEq ?? null,
            petrolTankLitres: pt.petrolTankLitres ?? null,
          },
        });
        const ptTransIds: string[] = [];
        for (const tr of pt.transmissions) {
          const createdTr = await tx.transmission.create({
            data: {
              powertrainId: createdPt.id,
              type: tr.type,
              gears: tr.gears ?? null,
              paddleShifters: tr.paddleShifters,
              araiMileage: tr.araiMileage ?? null,
              realWorldMileage: tr.realWorldMileage ?? null,
              zeroTo60: tr.zeroTo60 ?? null,
              zeroTo100: tr.zeroTo100 ?? null,
              topSpeed: tr.topSpeed ?? null,
            },
          });
          ptTransIds.push(createdTr.id);
        }
        transmissionIds.push(ptTransIds);
      }

      // Variants + FeatureValues + ExShowroomPrice
      for (let idx = 0; idx < d.variants.length; idx++) {
        const v = d.variants[idx];
        const pt = d.powertrains[v.powertrainIdx] ?? d.powertrains[0];
        const tr = pt?.transmissions[v.transmissionIdx] ?? pt?.transmissions[0];
        const trId = transmissionIds[v.powertrainIdx]?.[v.transmissionIdx] ?? transmissionIds[0]?.[0] ?? null;

        const mergedSpecs = {
          engineCc: pt?.engineCc ?? 0,
          powerBhp: pt?.powerBhp ?? 0,
          torqueNm: pt?.torqueNm ?? 0,
          mileageArai: tr?.araiMileage ?? 0,
          realWorldMileage: tr?.realWorldMileage ?? 0,
          rangeKm: pt?.rangeKmClaimed ?? 0,
          batteryKwh: pt?.batteryKwh ?? 0,
          seating: d.seating ?? 5,
          ...d.dimensions,
          ...d.chassis,
        };

        const createdVar = await tx.variant.create({
          data: {
            modelId: model.id,
            name: v.name,
            code: v.code ?? null,
            trimRank: v.trimRank || idx + 1,
            fuel: v.fuel,
            transmission: v.transmission,
            transmissionId: trId,
            drivetrain: v.drivetrain ?? null,
            availability: v.availability ?? null,
            description: v.description ?? null,
            exShowroomPrice: v.exShowroomPrice,
            isBase: v.isBase || idx === 0,
            isTop: v.isTop || idx === d.variants.length - 1,
            status: v.status,
            specs: mergedSpecs as object,
            features: v.features as object,
          },
        });

        if (v.featureValues.length > 0) {
          await tx.featureValue.createMany({
            data: v.featureValues.map((fv) => ({
              variantId: createdVar.id,
              featureKey: fv.featureKey,
              value: fv.value ?? null,
              availability: fv.availability,
            })),
          });
        }

        // Sync base all-India ex-showroom price into pricing engine
        await tx.exShowroomPrice.create({
          data: {
            variantId: createdVar.id,
            stateCode: null,
            pricePaise: BigInt(v.exShowroomPrice) * BigInt(100),
            effectiveFrom: new Date(),
            source: d.dataSource || "Admin CMS",
          },
        });
      }

      // Safety Rating
      await tx.safetyRating.upsert({
        where: { modelId: model.id },
        update: {
          agency: d.safetyRating.agency,
          adultStars: d.safetyRating.adultStars ?? null,
          childStars: d.safetyRating.childStars ?? null,
          testedYear: d.safetyRating.testedYear ?? null,
          reportUrl: d.safetyRating.reportUrl ?? null,
        },
        create: {
          modelId: model.id,
          agency: d.safetyRating.agency,
          adultStars: d.safetyRating.adultStars ?? null,
          childStars: d.safetyRating.childStars ?? null,
          testedYear: d.safetyRating.testedYear ?? null,
          reportUrl: d.safetyRating.reportUrl ?? null,
        },
      });

      // Colours are recreated on every save, so media link to them by name → fresh id.
      const colourIdByName = new Map<string, string>();
      if (d.colours.length > 0) {
        const created = await tx.colour.createManyAndReturn({
          data: d.colours.map((c) => ({
            modelId: model.id,
            name: c.name,
            hex: c.hex,
            hex2: c.hex2 ?? null,
            imageUrl: c.imageUrl ?? null,
            priceDelta: c.priceDelta,
          })),
          select: { id: true, name: true },
        });
        for (const c of created) colourIdByName.set(c.name.trim().toLowerCase(), c.id);
      }

      if (d.media.length > 0) {
        await tx.media.createMany({
          data: d.media.map((m, i) => ({
            modelId: model.id,
            kind: m.kind,
            url: m.url,
            alt: m.alt,
            order: m.order || i + 1,
            colourId: (m.colourName && colourIdByName.get(m.colourName.trim().toLowerCase())) || null,
          })),
        });
      }

      if (d.faqs.length > 0) {
        await tx.fAQ.createMany({
          data: d.faqs.map((f, i) => ({
            modelId: model.id,
            question: f.question,
            answer: f.answer,
            order: i + 1,
          })),
        });
      }

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: d.id ? "WIZARD_UPDATE" : "WIZARD_CREATE",
          entity: "Model",
          entityId: model.id,
          diff: { name: model.name, variantCount: d.variants.length, status: model.status },
        },
      });

      return model;
    });

    revalidateTag(PRICING_TAG, "max");
    revalidatePath("/");
    revalidatePath("/new-cars");
    revalidatePath("/new-bikes");
    revalidatePath(`/${brand.slug}-${d.type === "CAR" ? "cars" : "bikes"}`);
    revalidatePath(`/${brand.slug}-${d.type === "CAR" ? "cars" : "bikes"}/${saved.slug}`);

    return NextResponse.json({ ok: true, model: saved });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to save model" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN"]);
    const body = await req.json().catch(() => ({}));
    if (body.restoreSamples) {
      const res = await prisma.model.updateMany({
        where: { isSample: true, deletedAt: { not: null } },
        data: { deletedAt: null },
      });
      await prisma.auditLog.create({
        data: { userId: session.userId, action: "RESTORE_SAMPLES", entity: "Model", entityId: "samples", diff: { count: res.count } },
      });
      revalidatePath("/");
      revalidatePath("/new-cars");
      revalidatePath("/new-bikes");
      return NextResponse.json({ ok: true, restoredCount: res.count });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed" }, { status: 403 });
  }
}
