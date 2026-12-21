import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { revalidateCatalog } from "@/lib/catalog";
import { errorResponse } from "@/lib/http-error";
import { isImageRef } from "@/lib/validation";
import { slugify } from "@/lib/utils";
import { bustPricing } from "@/modules/pricing/server/admin";
import { setAllIndiaExShowroom, setExShowroomPrice } from "@/modules/pricing/server/ex-showroom";
import { refreshPriceText } from "@/lib/price-text";

/**
 * The XLSX parser buffers and expands the whole workbook in memory, so cap the upload
 * and the number of rows before parsing. We pin SheetJS's patched 0.20.x build (the npm
 * registry copy is frozen at 0.18.5 with known prototype-pollution/ReDoS advisories).
 */
const MAX_IMPORT_BYTES = 10 * 1024 * 1024;
const MAX_IMPORT_ROWS = 5000;


/** GET: Download multi-sheet Excel template for bulk vehicle import */
export async function GET() {
  try {
    await requirePermission("vehicles.view");
  } catch (err) {
    return errorResponse(err);
  }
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
        motorKw: 0,
        powerBhp: 118,
        torqueNm: 170,
        mileageArai: 17.5,
        batteryKwh: 0,
        rangeKm: 0,
        seating: 5,
        kerbWeightKg: 1210,
        lengthMm: 4308,
        groundClearanceMm: 208,
        gstRatePct: 28,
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
        url: "/brand/article-default.svg",
        alt: "Tata Curvv exterior front view",
      },
    ]),
    "Images"
  );

  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet([
      { modelSlug: "curvv", variantName: "Smart", stateCode: "MH", citySlug: "", exShowroomPrice: 999000 },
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
    const session = await requirePermission("vehicles.edit");
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const commit = formData.get("commit") === "true";

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }
    if (file.size <= 0) {
      return NextResponse.json({ error: "The uploaded file is empty" }, { status: 400 });
    }
    if (file.size > MAX_IMPORT_BYTES) {
      return NextResponse.json(
        { error: `File is too large. The maximum import size is ${MAX_IMPORT_BYTES / (1024 * 1024)} MB.` },
        { status: 413 },
      );
    }

    const buf = Buffer.from(await file.arrayBuffer());
    const wb = XLSX.read(buf);

    const vehiclesSheet = wb.Sheets["Vehicles"] ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets["Vehicles"]) : [];
    const variantsSheet = wb.Sheets["Variants"] ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets["Variants"]) : [];
    const specsSheet = wb.Sheets["Specifications"] ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets["Specifications"]) : [];
    const coloursSheet = wb.Sheets["Colours"] ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets["Colours"]) : [];
    const imagesSheet = wb.Sheets["Images"] ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets["Images"]) : [];
    const cityPricingSheet = wb.Sheets["CityPricing"] ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets["CityPricing"]) : [];

    const rowCount = Math.max(
      vehiclesSheet.length,
      variantsSheet.length,
      specsSheet.length,
      coloursSheet.length,
      imagesSheet.length,
      cityPricingSheet.length,
    );
    if (rowCount > MAX_IMPORT_ROWS) {
      return NextResponse.json(
        { error: `Too many rows. The maximum is ${MAX_IMPORT_ROWS} rows per sheet.` },
        { status: 413 },
      );
    }

    const errors: Array<{ sheet: string; row: number; message: string }> = [];
    const [brands, states] = await Promise.all([prisma.brand.findMany(), prisma.state.findMany({ select: { code: true } })]);
    const brandBySlug = new Map(brands.map((b) => [b.slug, b]));
    const validStates = new Set(states.map((s) => s.code));

    // Model slugs are unique across all brands: an existing slug under another brand is a clash, not an update.
    const sheetSlugs = vehiclesSheet.map((r) => slugify(String(r.name || "").trim())).filter(Boolean);
    const existingBySlug = new Map(
      (await prisma.model.findMany({ where: { slug: { in: sheetSlugs } }, select: { slug: true, brandId: true, deletedAt: true } })).map((m) => [m.slug, m]),
    );

    const seenModels = new Set<string>();
    for (let i = 0; i < vehiclesSheet.length; i++) {
      const r = vehiclesSheet[i];
      const brandSlug = String(r.brandSlug || "").trim();
      const name = String(r.name || "").trim();
      const brand = brandBySlug.get(brandSlug);
      if (!brandSlug || !brand) {
        errors.push({ sheet: "Vehicles", row: i + 2, message: `Unknown brandSlug "${brandSlug}"` });
      }
      if (!name) {
        errors.push({ sheet: "Vehicles", row: i + 2, message: "Missing model name" });
      }
      const slug = slugify(name);
      const clash = existingBySlug.get(slug);
      if (brand && clash && clash.brandId !== brand.id) {
        const owner = brands.find((b) => b.id === clash.brandId)?.name ?? "another brand";
        errors.push({ sheet: "Vehicles", row: i + 2, message: `Model slug "${slug}" already belongs to ${owner}. Rename the model (e.g. "${brand.name} ${name}").` });
      }
      if (seenModels.has(slug)) {
        errors.push({ sheet: "Vehicles", row: i + 2, message: `Duplicate model "${name}" in sheet` });
      }
      seenModels.add(slug);
    }

    for (let i = 0; i < imagesSheet.length; i++) {
      const url = String(imagesSheet[i].url || "").trim();
      if (!isImageRef(url)) errors.push({ sheet: "Images", row: i + 2, message: `Image url must start with / or http(s):// ("${url}")` });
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

    const cityPricingSlugs = [...new Set(cityPricingSheet.map((r) => String(r.modelSlug || "").trim()).filter(Boolean))];
    const requestedCitySlugs = [...new Set(cityPricingSheet.map((r) => String(r.citySlug || "").trim().toLowerCase()).filter(Boolean))];
    const [existingVariantsForCityPricing, citiesForCityPricing] = await Promise.all([
      cityPricingSlugs.length
        ? prisma.variant.findMany({
            where: { model: { slug: { in: cityPricingSlugs }, deletedAt: null } },
            select: { id: true, name: true, model: { select: { slug: true } } },
          })
        : Promise.resolve([]),
      requestedCitySlugs.length
        ? prisma.city.findMany({ where: { slug: { in: requestedCitySlugs } }, select: { id: true, slug: true, stateCode: true } })
        : Promise.resolve([]),
    ]);
    const existingVariantMap = new Map(existingVariantsForCityPricing.map((v) => [`${v.model.slug}:${v.name.toLowerCase()}`, v.id]));
    const cityMap = new Map(citiesForCityPricing.map((c) => [c.slug, c]));
    const seenCityPricing = new Set<string>();
    for (let i = 0; i < cityPricingSheet.length; i++) {
      const r = cityPricingSheet[i];
      const modelSlug = String(r.modelSlug || "").trim();
      const variantName = String(r.variantName || "").trim();
      const rawCitySlug = String(r.citySlug || "").trim().toLowerCase();
      const city = rawCitySlug ? cityMap.get(rawCitySlug) : undefined;
      if (rawCitySlug && !city) {
        errors.push({ sheet: "CityPricing", row: i + 2, message: `Unknown citySlug "${rawCitySlug}"` });
      }
      const stateCode = String(r.stateCode || city?.stateCode || "").trim().toUpperCase();
      const price = Number(r.exShowroomPrice);
      if (!modelSlug || !variantName) {
        errors.push({ sheet: "CityPricing", row: i + 2, message: "Missing modelSlug or variantName" });
      }
      if (!/^[A-Z]{2}$/.test(stateCode) || !validStates.has(stateCode)) {
        errors.push({ sheet: "CityPricing", row: i + 2, message: `Unknown stateCode "${stateCode}"` });
      }
      if (city?.stateCode && city.stateCode !== stateCode) {
        errors.push({ sheet: "CityPricing", row: i + 2, message: `citySlug "${rawCitySlug}" belongs to state ${city.stateCode}, not ${stateCode}` });
      }
      if (!Number.isFinite(price) || price <= 0) {
        errors.push({ sheet: "CityPricing", row: i + 2, message: `Invalid exShowroomPrice for ${variantName}` });
      }
      const vKey = `${modelSlug}:${variantName.toLowerCase()}`;
      if (modelSlug && variantName && !seenVariants.has(vKey) && !existingVariantMap.has(vKey)) {
        errors.push({ sheet: "CityPricing", row: i + 2, message: `Unknown variant "${variantName}" for model "${modelSlug}"` });
      }
      const cpKey = `${vKey}:${stateCode}:${city?.id ?? "*"}`;
      if (seenCityPricing.has(cpKey)) {
        errors.push({ sheet: "CityPricing", row: i + 2, message: `Duplicate CityPricing row for ${modelSlug} / ${variantName} / ${stateCode}${rawCitySlug ? ` / ${rawCitySlug}` : ""}` });
      }
      seenCityPricing.add(cpKey);
    }

    if (!commit) {
      return NextResponse.json({
        preview: {
          vehiclesCount: vehiclesSheet.length,
          variantsCount: variantsSheet.length,
          specsCount: specsSheet.length,
          coloursCount: coloursSheet.length,
          imagesCount: imagesSheet.length,
          cityPricingCount: cityPricingSheet.length,
          errors,
        },
      });
    }

    if (errors.length > 0) {
      return NextResponse.json({ error: "Fix validation errors before committing", errors }, { status: 400 });
    }

    let createdCount = 0;
    let updatedCount = 0;
    let liveUpdatedCount = 0;
    let cityPricingUpdatedCount = 0;

    await prisma.$transaction(async (tx) => {
      const importedVariantMap = new Map<string, string>(existingVariantMap);
      const repricedModelIds = new Set<string>();
      for (const r of vehiclesSheet) {
        const brand = brandBySlug.get(String(r.brandSlug).trim())!;
        const name = String(r.name).trim();
        const slug = slugify(name);
        const type = String(r.type || "CAR").toUpperCase() === "BIKE" ? "BIKE" : "CAR";

        const existing = await tx.model.findUnique({ where: { slug } });
        // New models start as DRAFT. Existing models keep their status: importing new prices or variants for a
        // live model must not take it off the site.
        const model = existing
          ? await tx.model.update({
              where: { id: existing.id },
              data: {
                bodyType: String(r.bodyType || existing.bodyType),
                segment: String(r.segment || existing.segment),
                summary: String(r.summary || existing.summary),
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

        if (existing) {
          updatedCount++;
          if (existing.status !== "DRAFT" && !existing.deletedAt) liveUpdatedCount++;
        } else createdCount++;

        const modelVars = variantsSheet.filter((v) => String(v.modelSlug).trim() === slug);
        for (const v of modelVars) {
          const vName = String(v.variantName).trim();
          const price = Number(v.exShowroomPrice);
          const specRow = specsSheet.find((s) => String(s.modelSlug).trim() === slug && String(s.variantName).trim() === vName);
          const specsObj = specRow
            ? {
                engineCc: Number(specRow.engineCc || 0),
                motorKw: Number(specRow.motorKw || 0),
                powerBhp: Number(specRow.powerBhp || 0),
                torqueNm: Number(specRow.torqueNm || 0),
                mileageArai: Number(specRow.mileageArai || 0),
                batteryKwh: Number(specRow.batteryKwh || 0),
                rangeKm: Number(specRow.rangeKm || 0),
                seating: Number(specRow.seating || 0),
                kerbWeightKg: Number(specRow.kerbWeightKg || 0),
                lengthMm: Number(specRow.lengthMm || 0),
                groundClearanceMm: Number(specRow.groundClearanceMm || 0),
                ...(Number(specRow.gstRatePct) > 0 ? { gstRatePct: Number(specRow.gstRatePct) } : {}),
              }
            : {};

          const existingVar = await tx.variant.findFirst({ where: { modelId: model.id, name: vName } });
          let variantId: string;
          if (existingVar) {
            await tx.variant.update({
              where: { id: existingVar.id },
              data: {
                exShowroomPrice: price,
                fuel: String(v.fuel || existingVar.fuel),
                transmission: String(v.transmission || existingVar.transmission),
                ...(specRow ? { specs: specsObj } : {}),
              },
            });
            if (existingVar.exShowroomPrice !== price) {
              await tx.priceHistory.create({
                data: { variantId: existingVar.id, oldPrice: existingVar.exShowroomPrice, newPrice: price, changedBy: session.email },
              });
            }
            variantId = existingVar.id;
          } else {
            const created = await tx.variant.create({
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
            variantId = created.id;
          }
          importedVariantMap.set(`${slug}:${vName.toLowerCase()}`, variantId);
          repricedModelIds.add(model.id);
          // The on-road engine reads this table first; keep it in step with the imported price.
          await setAllIndiaExShowroom(tx, { variantId, rupees: price, source: `Excel import: ${file.name}`, updatedBy: session.email });
        }

        // Colours and photos are matched by name / URL so importing the same file twice doesn't duplicate them.
        const modelColours = coloursSheet.filter((c) => String(c.modelSlug).trim() === slug);
        for (const c of modelColours) {
          const colourName = String(c.name || "Standard").trim();
          const data = {
            hex: String(c.hex || "#1B3FC4"),
            hex2: c.hex2 ? String(c.hex2) : null,
            priceDelta: Number(c.priceDelta || 0),
          };
          const same = await tx.colour.findFirst({ where: { modelId: model.id, name: colourName } });
          if (same) await tx.colour.update({ where: { id: same.id }, data });
          else await tx.colour.create({ data: { modelId: model.id, name: colourName, ...data } });
        }

        const modelImages = imagesSheet.filter((m) => String(m.modelSlug).trim() === slug);
        if (modelImages.length > 0) {
          const have = new Set((await tx.media.findMany({ where: { modelId: model.id }, select: { url: true } })).map((m) => m.url));
          let order = have.size;
          for (const m of modelImages) {
            const url = String(m.url).trim();
            if (have.has(url)) continue;
            have.add(url);
            await tx.media.create({
              data: {
                modelId: model.id,
                kind: "EXTERIOR",
                url,
                alt: String(m.alt || `${brand.name} ${name}`),
                order: ++order,
              },
            });
          }
        }
      }

      for (const r of cityPricingSheet) {
        const modelSlug = String(r.modelSlug || "").trim();
        const variantName = String(r.variantName || "").trim();
        const rawCitySlug = String(r.citySlug || "").trim().toLowerCase();
        const city = rawCitySlug ? cityMap.get(rawCitySlug) : undefined;
        const stateCode = String(r.stateCode || city?.stateCode || "").trim().toUpperCase();
        const price = Number(r.exShowroomPrice);
        const variantId = importedVariantMap.get(`${modelSlug}:${variantName.toLowerCase()}`);
        if (!variantId) continue;
        const changed = await setExShowroomPrice(tx, {
          variantId,
          stateCode,
          cityId: city?.id ?? null,
          rupees: price,
          source: `Excel import (CityPricing): ${file.name}`,
          updatedBy: session.email,
        });
        if (changed) cityPricingUpdatedCount++;
      }

      for (const modelId of repricedModelIds) await refreshPriceText(tx, modelId);

      await tx.vehicleImportJob.create({
        data: {
          userId: session.userId,
          fileName: file.name,
          totalRows: vehiclesSheet.length + variantsSheet.length + cityPricingSheet.length,
          createdCount,
          updatedCount: updatedCount + cityPricingUpdatedCount,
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
          diff: { createdCount, updatedCount, liveUpdatedCount, cityPricingUpdatedCount },
        },
      });
    }, { maxWait: 10_000, timeout: 120_000 });

    // Updated live models show new prices/specs right away.
    bustPricing();
    revalidateCatalog("models");
    revalidatePath("/");
    revalidatePath("/new-cars");
    revalidatePath("/new-bikes");
    revalidatePath("/admin");

    return NextResponse.json({
      ok: true,
      report: {
        createdCount,
        updatedCount,
        liveUpdatedCount,
        cityPricingUpdatedCount,
        note: "New models are saved as DRAFT for review before publishing. Models that were already live stay live with the new data.",
      },
    });
  } catch (err) {
    return errorResponse(err, "Import failed");
  }
}

