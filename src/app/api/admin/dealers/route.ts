import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/rbac";
import { revalidateCatalog } from "@/lib/catalog";
import { recordAudit } from "@/lib/audit";
import { errorResponse } from "@/lib/http-error";

const DealerFields = {
  brandId: z.string().min(1, "Choose a brand"),
  cityId: z.string().min(1, "Choose a city"),
  name: z.string().trim().min(2, "Dealer name required").max(120),
  address: z.string().trim().min(5, "Address required").max(300),
  phone: z.string().trim().regex(/^[0-9+\-\s]{8,20}$/, "Enter a valid phone number"),
  email: z.string().trim().email("Enter a valid email"),
  hours: z.string().trim().min(3).max(80),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
};

const CreateSchema = z.object({ ...DealerFields, hours: DealerFields.hours.default("Mon–Sat 9:30 AM – 7:00 PM") });
const UpdateSchema = z.object(DealerFields).partial().extend({ id: z.string().min(1) });

/** Dealer pages and lead routing read dealers from the cached catalogue. */
async function refreshDealers(brandId?: string, cityId?: string) {
  revalidateCatalog("dealers");
  if (brandId && cityId) {
    const [brand, city] = await Promise.all([
      prisma.brand.findUnique({ where: { id: brandId }, select: { slug: true } }),
      prisma.city.findUnique({ where: { id: cityId }, select: { slug: true } }),
    ]);
    if (brand && city) revalidatePath(`/dealers/${brand.slug}/${city.slug}`);
  }
}

const firstIssue = (e: z.ZodError) => e.issues[0]?.message ?? "Invalid dealer";

export async function POST(req: NextRequest) {
  try {
    const session = await requirePermission("dealers.manage");
    const parsed = CreateSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
    const dealer = await prisma.dealer.create({ data: parsed.data });
    await recordAudit({ userId: session.userId, action: "CREATE", entity: "Dealer", entityId: dealer.id, newValue: { name: dealer.name }, req });
    await refreshDealers(dealer.brandId, dealer.cityId);
    return NextResponse.json({ ok: true, dealer });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await requirePermission("dealers.manage");
    const parsed = UpdateSchema.safeParse(await req.json());
    if (!parsed.success) return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
    const { id, ...data } = parsed.data;
    const before = await prisma.dealer.findUnique({ where: { id }, select: { brandId: true, cityId: true } });
    if (!before) return NextResponse.json({ error: "Dealer not found" }, { status: 404 });
    const dealer = await prisma.dealer.update({ where: { id }, data });
    await recordAudit({ userId: session.userId, action: "UPDATE", entity: "Dealer", entityId: id, newValue: data, req });
    await refreshDealers(before.brandId, before.cityId);
    await refreshDealers(dealer.brandId, dealer.cityId);
    return NextResponse.json({ ok: true, dealer });
  } catch (err) {
    return errorResponse(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requirePermission("dealers.manage");
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Dealer id required" }, { status: 400 });
    // Keep the leads that were sent to this dealer; just unlink them.
    await prisma.lead.updateMany({ where: { dealerId: id }, data: { dealerId: null } });
    const dealer = await prisma.dealer.delete({ where: { id } });
    await recordAudit({ userId: session.userId, action: "DELETE", entity: "Dealer", entityId: id, req });
    await refreshDealers(dealer.brandId, dealer.cityId);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return errorResponse(err);
  }
}
