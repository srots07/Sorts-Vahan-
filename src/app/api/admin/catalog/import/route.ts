import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { slugify } from "@/lib/utils";
import { PRICING_TAG } from "@/modules/pricing/server/data";

/** GET: Download multi-sheet Excel template for bulk vehicle import */
export async function GET() {
  const wb = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      {
        brandSlug: "tata",
        type: "CAR",
        name: "Curvv",
        bodyType: "Coupe",
        segment: "Mid-Size SUV",
        status: "DRAFT",
        summary: "Stylish coupe-SUV with turbo-petrol, diesel, and EV options.",
      },
    ]),
    "Vehicles"
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      {
        modelSlug: "curvv",
        variantName: "Smart",
        fuel: "Petrol",
        transmission: "Manual",
        exShowroomPrice: 999000,
        isBase: true,
        isTop: false,
      },
      {
        modelSlug: "curvv",
        variantName: "Accomplished+ A",
        fuel: "Petrol",
        transmission: "DCT",
        exShowroomPrice: 1749000,
        isBase: false,
        isTop: true,
      },
    ]),
    "Variants"
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      {
        modelSlug: "curvv",
        variantName: "Smart",
        engineCc: 1199,
        powerBhp: 118,
        torqueNm: 170,
        mileageArai: 17.5,
        groundClearanceMm: 208,
      },
    ]),
    "Specifications"
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      {
        modelSlug: "curvv",
        variantName: "Smart",
        featureKey: "airbagsCount",
        value: "6",
        availability: "AVAILABLE",
      },
    ]),
    "Features"
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      { modelSlug: "curvv", name: "Flame Red", hex: "#D62839", hex2: "#10131F", priceDelta: 15000 },
    ]),
    "Colours"
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      {
        modelSlug: "curvv",
        kind: "EXTERIOR",
        url: "https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1200&q=80",
        alt: "Tata Curvv exterior front view",
      },
    ]),
    "Images"
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      { modelSlug: "curvv", variantName: "Smart", stateCode: "MH", exShowroomPrice: 999000 },
    ]),
    "CityPricing"
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      { modelSlug: "curvv", question: "What is the ground clearance?", answer: "208 mm." },
    ]),
    "Reviews"
  );

  const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="sortsvahan-catalog-template.xlsx"',
    },
  });
}

/** POST: Parse, validate, preview, or commit multi-sheet XLSX/CSV import */
export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "DATA_ENTRY"]);
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const commit = formData.get("commit") === "true";

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const wb = XLSX.read(buf);

    const vehiclesSheet = wb.Sheets["Vehicles"] ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets["Vehicles"]) : [];
    const variantsSheet = wb.Sheets["Variants"] ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets["Variants"]) : [];
    const specsSheet = wb.Sheets["Specifications"] ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets["Specifications"]) : [];
    const coloursSheet = wb.Sheets["Colours"] ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets["Colours"]) : [];
    const imagesSheet = wb.Sheets["Images"] ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets["Images"]) : [];

    const errors: Array<{ sheet: string; row: number; message: string }> = [];
    const brands = await prisma.brand.findMany();
    const brandBySlug = new Map(brands.map((b) => [b.slug, b]));

    const seenModels = new Set<string>();
    for (let i = 0; i < vehiclesSheet.length; i++) {
      const r = vehiclesSheet[i];
      const brandSlug = String(r.brandSlug || "").trim();
      const name = String(r.name || "").trim();
      if (!brandSlug || !brandBySlug.has(brandSlug)) {
        errors.push({ sheet: "Vehicles", row: i + 2, message: `Unknown brandSlug "${brandSlug}"` });
      }
      if (!name) {
        errors.push({ sheet: "Vehicles", row: i + 2, message: "Missing model name" });
      }
      const key = `${brandSlug}:${slugify(name)}`;
      if (seenModels.has(key)) {
        errors.push({ sheet: "Vehicles", row: i + 2, message: `Duplicate model "${name}" in sheet` });
      }
      seenModels.add(key);
    }

    const seenVariants = new Set<string>();
    for (let i = 0; i < variantsSheet.length; i++) {
      const r = variantsSheet[i];
      const modelSlug = String(r.modelSlug || "").trim();
      const variantName = String(r.variantName || "").trim();
      const price = Number(r.exShowroomPrice);
      if (!modelSlug || !variantName) {
        errors.push({ sheet: "Variants", row: i + 2, message: "Missing modelSlug or variantName" });
      }
      if (!Number.isFinite(price) || price <= 0) {
        errors.push({ sheet: "Variants", row: i + 2, message: `Invalid exShowroomPrice for ${variantName}` });
      }
      const vKey = `${modelSlug}:${variantName.toLowerCase()}`;
      if (seenVariants.has(vKey)) {
        errors.push({ sheet: "Variants", row: i + 2, message: `Duplicate variant "${variantName}" for ${modelSlug}` });
      }
      seenVariants.add(vKey);
    }

    if (!commit) {
      return NextResponse.json({
        preview: {
          vehiclesCount: vehiclesSheet.length,
          variantsCount: variantsSheet.length,
          specsCount: specsSheet.length,
          coloursCount: coloursSheet.length,
          imagesCount: imagesSheet.length,
          errors,
        },
      });
    }

    if (errors.length > 0) {
      return NextResponse.json({ error: "Fix validation errors before committing", errors }, { status: 400 });
    }

    let createdCount = 0;
    let updatedCount = 0;

    await prisma.$transaction(async (tx) => {
      for (const r of vehiclesSheet) {
        const brand = brandBySlug.get(String(r.brandSlug).trim())!;
        const name = String(r.name).trim();
        const slug = slugify(name);
        const type = String(r.type || "CAR").toUpperCase() === "BIKE" ? "BIKE" : "CAR";

        const existing = await tx.model.findUnique({ where: { slug } });
        const model = existing
          ? await tx.model.update({
              where: { id: existing.id },
              data: {
                bodyType: String(r.bodyType || existing.bodyType),
                segment: String(r.segment || existing.segment),
                summary: String(r.summary || existing.summary),
                status: "DRAFT", // Imported vehicles stay DRAFT until validated/published
              },
            })
          : await tx.model.create({
              data: {
                brandId: brand.id,
                type,
                name,
                slug,
                bodyType: String(r.bodyType || "SUV"),
                segment: String(r.segment || "Compact"),
                status: "DRAFT",
                summary: String(r.summary || `${brand.name} ${name}`),
                isSample: false,
              },
            });

        if (existing) updatedCount++;
        else createdCount++;

        const modelVars = variantsSheet.filter((v) => String(v.modelSlug).trim() === slug);
        for (const v of modelVars) {
          const vName = String(v.variantName).trim();
          const price = Number(v.exShowroomPrice);
          const specRow = specsSheet.find((s) => String(s.modelSlug).trim() === slug && String(s.variantName).trim() === vName);
          const specsObj = specRow
            ? {
                engineCc: Number(specRow.engineCc || 0),
                powerBhp: Number(specRow.powerBhp || 0),
                torqueNm: Number(specRow.torqueNm || 0),
                mileageArai: Number(specRow.mileageArai || 0),
                groundClearanceMm: Number(specRow.groundClearanceMm || 0),
              }
            : {};

          const existingVar = await tx.variant.findFirst({ where: { modelId: model.id, name: vName } });
          if (existingVar) {
            await tx.variant.update({
              where: { id: existingVar.id },
              data: {
                exShowroomPrice: price,
                fuel: String(v.fuel || existingVar.fuel),
                transmission: String(v.transmission || existingVar.transmission),
                specs: specsObj,
              },
            });
          } else {
            await tx.variant.create({
              data: {
                modelId: model.id,
                name: vName,
                fuel: String(v.fuel || "Petrol"),
                transmission: String(v.transmission || "Manual"),
                exShowroomPrice: price,
                isBase: Boolean(v.isBase),
                isTop: Boolean(v.isTop),
                specs: specsObj,
                features: {},
              },
            });
          }
        }

        const modelColours = coloursSheet.filter((c) => String(c.modelSlug).trim() === slug);
        for (const c of modelColours) {
          await tx.colour.create({
            data: {
              modelId: model.id,
              name: String(c.name || "Standard"),
              hex: String(c.hex || "#1B3FC4"),
              hex2: c.hex2 ? String(c.hex2) : null,
              priceDelta: Number(c.priceDelta || 0),
            },
          });
        }

        const modelImages = imagesSheet.filter((m) => String(m.modelSlug).trim() === slug);
        for (let idx = 0; idx < modelImages.length; idx++) {
          const m = modelImages[idx];
          await tx.media.create({
            data: {
              modelId: model.id,
              kind: "EXTERIOR",
              url: String(m.url),
              alt: String(m.alt || `${brand.name} ${name}`),
              order: idx + 1,
            },
          });
        }
      }

      await tx.vehicleImportJob.create({
        data: {
          userId: session.userId,
          fileName: file.name,
          totalRows: vehiclesSheet.length + variantsSheet.length,
          createdCount,
          updatedCount,
          errorCount: 0,
          status: "COMPLETED",
        },
      });

      await tx.auditLog.create({
        data: {
          userId: session.userId,
          action: "MULTI_SHEET_IMPORT",
          entity: "Model",
          entityId: file.name,
          diff: { createdCount, updatedCount },
        },
      });
    });

    revalidateTag(PRICING_TAG, "max");
    revalidatePath("/admin");

    return NextResponse.json({
      ok: true,
      report: { createdCount, updatedCount, note: "Imported models are saved as DRAFT for review before publishing." },
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Import failed" }, { status: 400 });
  }
}

