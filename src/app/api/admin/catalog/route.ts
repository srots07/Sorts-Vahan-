import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requirePermission, requireStaffSession } from "@/lib/rbac";
import { revalidateCatalog } from "@/lib/catalog";
import { HttpError, errorResponse } from "@/lib/http-error";
import { ensureFeatureCatalog } from "@/modules/catalog/feature-catalog";
import { pruneDiscontinuedModel } from "@/modules/catalog/discontinue";
import { FullVehicleWizardSchema } from "@/modules/catalog/schemas";
import { getBrandUrl } from "@/lib/utils";
import { bustPricing } from "@/modules/pricing/server/admin";
import { setAllIndiaExShowroom } from "@/modules/pricing/server/ex-showroom";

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

export async function GET(req: NextRequest) {
  try {
    await requirePermission("vehicles.view");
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
    return errorResponse(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const { session, permissions } = await requireStaffSession();
    if (!permissions.has("vehicles.edit")) {
      throw new HttpError(403, 'Forbidden: you need the "Create & Edit Vehicles" permission (vehicles.edit).');
    }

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

    const before = d.id ? await prisma.model.findUnique({ where: { id: d.id }, select: { status: true, slug: true } }) : null;
    if (d.id && !before) return NextResponse.json({ error: "Model not found" }, { status: 404 });
    // Putting a model live (or taking it off) is a publish action.
    const statusChange = before ? before.status !== d.status : d.status !== "DRAFT";
    if (statusChange && !permissions.has("vehicles.publish")) {
      throw new HttpError(403, 'Forbidden: changing a model\'s status needs the "Publish Vehicles" permission (vehicles.publish). Save it as DRAFT instead.');
    }

    const saved = await prisma.$transaction(
      async (tx) => {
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

        // Variants are kept (matched by id) so their ids — and everything that points at them: price history,
        // leads, dealer-confirmed quotes, offers — survive an edit. Other child rows are replaced.
        const existingVariants = d.id
          ? await tx.variant.findMany({ where: { modelId: model.id }, select: { id: true, exShowroomPrice: true } })
          : [];
        const existingById = new Map(existingVariants.map((v) => [v.id, v]));

        if (d.id) {
          await tx.powertrain.deleteMany({ where: { modelId: model.id } }); // variants' transmissionId → NULL, re-set below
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
        const keptIds = new Set<string>();
        for (let idx = 0; idx < d.variants.length; idx++) {
          const v = d.variants[idx];
          const pt = d.powertrains[v.powertrainIdx] ?? d.powertrains[0];
          const tr = pt?.transmissions[v.transmissionIdx] ?? pt?.transmissions[0];
          const trId = transmissionIds[v.powertrainIdx]?.[v.transmissionIdx] ?? transmissionIds[0]?.[0] ?? null;

          const mergedSpecs = {
            engineCc: pt?.engineCc ?? 0,
            motorKw: pt?.motorKw ?? 0,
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

          const variantData = {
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
          };

          const prev = v.id ? existingById.get(v.id) : undefined;
          let variantId: string;
          if (prev && !keptIds.has(prev.id)) {
            await tx.variant.update({ where: { id: prev.id }, data: variantData });
            await tx.featureValue.deleteMany({ where: { variantId: prev.id } });
            if (prev.exShowroomPrice !== v.exShowroomPrice) {
              await tx.priceHistory.create({
                data: { variantId: prev.id, oldPrice: prev.exShowroomPrice, newPrice: v.exShowroomPrice, changedBy: session.email },
              });
            }
            variantId = prev.id;
          } else {
            const createdVar = await tx.variant.create({ data: { modelId: model.id, ...variantData } });
            variantId = createdVar.id;
          }
          keptIds.add(variantId);

          if (v.featureValues.length > 0) {
            await tx.featureValue.createMany({
              data: v.featureValues.map((fv) => ({
                variantId,
                featureKey: fv.featureKey,
                value: fv.value ?? null,
                availability: fv.availability,
              })),
              skipDuplicates: true,
            });
          }

          // Keep the pricing engine's all-India ex-showroom price in step (no-op when unchanged).
          await setAllIndiaExShowroom(tx, {
            variantId,
            rupees: v.exShowroomPrice,
            source: d.dataSource || "Admin CMS",
            updatedBy: session.email,
          });
        }

        // Variants removed in the wizard: delete them and the pricing rows that only they used.
        const removed = existingVariants.filter((v) => !keptIds.has(v.id)).map((v) => v.id);
        if (removed.length > 0) {
          await tx.exShowroomPrice.deleteMany({ where: { variantId: { in: removed } } });
          await tx.accessory.deleteMany({ where: { variantId: { in: removed } } });
          await tx.vehicleOffer.deleteMany({ where: { variantId: { in: removed } } });
          await tx.variant.deleteMany({ where: { id: { in: removed } } });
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
            diff: { name: model.name, variantCount: d.variants.length, removedVariants: removed.length, status: model.status },
          },
        });

        // A discontinued model keeps one photo and its variants (last price + specs); the rest is removed.
        if (model.status === "DISCONTINUED") await pruneDiscontinuedModel(tx, model.id);

        return model;
      },
      { maxWait: 10_000, timeout: 60_000 },
    );

    // Prices, specs, photos and status all live in the cached catalogue + pricing dataset.
    bustPricing();
    revalidateCatalog("models");
    for (const p of LISTING_PATHS) revalidatePath(p);
    const seg = getBrandUrl(d.type, brand.slug);
    revalidatePath(seg);
    revalidatePath(`${seg}/${saved.slug}`);
    if (before && before.slug !== saved.slug) revalidatePath(`${seg}/${before.slug}`);

    return NextResponse.json({ ok: true, model: saved });
  } catch (err) {
    return errorResponse(err, "Failed to save model");
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requirePermission("vehicles.publish");
    const body = await req.json().catch(() => ({}));
    if (body.restoreSamples) {
      const res = await prisma.model.updateMany({
        where: { isSample: true, deletedAt: { not: null } },
        data: { deletedAt: null },
      });
      await prisma.auditLog.create({
        data: { userId: session.userId, action: "RESTORE_SAMPLES", entity: "Model", entityId: "samples", diff: { count: res.count } },
      });
      revalidateCatalog("models");
      for (const p of LISTING_PATHS) revalidatePath(p);
      return NextResponse.json({ ok: true, restoredCount: res.count });
    }
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    return errorResponse(err);
  }
}
