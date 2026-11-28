import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { revalidateCatalog } from "@/lib/catalog";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth";
import { slugify } from "@/lib/utils";

const BrandSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Brand name required"),
  type: z.enum(["CAR", "BIKE", "BOTH"]),
  country: z.string().min(2).default("India"),
  about: z.string().min(5).default("Automotive manufacturer."),
  logo: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN", "DATA_ENTRY"]);
    const body = await req.json();
    const parsed = BrandSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid brand" }, { status: 400 });
    }
    const d = parsed.data;
    const slug = slugify(d.name);
    const logo =
      d.logo && d.logo.trim()
        ? d.logo.trim()
        : `https://ui-avatars.com/api/?name=${encodeURIComponent(d.name)}&background=${d.type === "BIKE" ? "5A12D4" : "1B3FC4"}&color=fff&bold=true&size=128`;

    const brand = await prisma.brand.create({
      data: {
        name: d.name.trim(),
        slug,
        type: d.type,
        country: d.country.trim(),
        about: d.about.trim(),
        logo,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "CREATE",
        entity: "Brand",
        entityId: brand.id,
        diff: { name: brand.name, type: brand.type },
      },
    });

    revalidateCatalog("brands", "models"); // a brand delete cascades to its models
    revalidatePath("/");
    revalidatePath("/new-cars");
    revalidatePath("/new-bikes");
    return NextResponse.json({ ok: true, brand });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to create brand" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireRole(["SUPER_ADMIN", "ADMIN"]);
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Brand id required" }, { status: 400 });

    await prisma.brand.delete({ where: { id } });
    await prisma.auditLog.create({
      data: { userId: session.userId, action: "DELETE", entity: "Brand", entityId: id },
    });

    revalidateCatalog("brands", "models"); // a brand delete cascades to its models
    revalidatePath("/");
    revalidatePath("/new-cars");
    revalidatePath("/new-bikes");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to delete brand" }, { status: 400 });
  }
}

