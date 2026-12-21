import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { revalidateCatalog } from "@/lib/catalog";
import { errorResponse } from "@/lib/http-error";
import { imageRef } from "@/lib/validation";
import { slugify } from "@/lib/utils";

const BrandTypes = z
  .array(z.enum(["CAR", "BIKE", "TRUCK", "AUTO", "BUS"]))
  .min(1, "Pick at least one vehicle type")
  .transform((t) => [...new Set(t)]);

const BrandSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Brand name required"),
  types: BrandTypes,
  country: z.string().trim().min(2).default("India"),
  about: z.string().trim().min(5).default("Automotive manufacturer."),
  logo: z.string().trim().optional(),
});

const BrandUpdateSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).optional(),
  types: BrandTypes.optional(),
  country: z.string().trim().min(2).optional(),
  about: z.string().trim().min(5).optional(),
  logo: imageRef.optional(),
});

function refreshBrands() {
  revalidateCatalog("brands", "models"); // brand name/logo appear on every model card
  revalidatePath("/");
  revalidatePath("/new-cars");
  revalidatePath("/new-bikes");
  revalidatePath("/new-trucks");
  revalidatePath("/new-autos");
  revalidatePath("/new-buses");
}

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission("vehicles.edit");
    const parsed = BrandSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid brand" }, { status: 400 });
    }
    const d = parsed.data;
    if (d.logo && !imageRef.safeParse(d.logo).success) {
      return NextResponse.json({ error: "Logo must be a path starting with / or a full https:// URL" }, { status: 400 });
    }
    const logo =
      d.logo ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(d.name)}&background=${d.types[0] === "BIKE" ? "5A12D4" : "1B3FC4"}&color=fff&bold=true&size=128`;

    const brand = await prisma.brand.create({
      data: { name: d.name, slug: slugify(d.name), types: d.types, country: d.country, about: d.about, logo },
    });

    await prisma.auditLog.create({
      data: { userId: session.userId, action: "CREATE", entity: "Brand", entityId: brand.id, diff: { name: brand.name, types: brand.types } },
    });

    refreshBrands();
    return NextResponse.json({ ok: true, brand });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Edit a brand's name, logo, country or description (the slug stays, so URLs don't break). */
export async function PUT(req: NextRequest) {
  try {
    const session = await requirePermission("vehicles.edit");
    const parsed = BrandUpdateSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid brand" }, { status: 400 });
    }
    const { id, ...data } = parsed.data;
    const brand = await prisma.brand.update({ where: { id }, data });
    await prisma.auditLog.create({
      data: { userId: session.userId, action: "UPDATE", entity: "Brand", entityId: id, diff: data },
    });
    refreshBrands();
    revalidatePath(`/${brand.slug}-cars`);
    revalidatePath(`/${brand.slug}-bikes`);
    revalidatePath(brand.slug.endsWith("-trucks") ? `/${brand.slug}` : `/${brand.slug}-trucks`);
    revalidatePath(brand.slug.endsWith("-autos") ? `/${brand.slug}` : `/${brand.slug}-autos`);
    return NextResponse.json({ ok: true, brand });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Deleting a brand removes all its models from the site, so it needs the publish permission. */
export async function DELETE(req: NextRequest) {
  try {
    const session = await requirePermission("vehicles.publish");
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Brand id required" }, { status: 400 });

    await prisma.brand.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { userId: session.userId, action: "DELETE", entity: "Brand", entityId: id },
    });

    refreshBrands();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
