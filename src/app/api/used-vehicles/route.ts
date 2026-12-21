import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { getSetting } from "@/lib/settings";

const CreateUsedSchema = z.object({
  type: z.enum(["CAR", "BIKE", "TRUCK", "AUTO", "BUS"]),
  sellerType: z.enum(["INDIVIDUAL", "DEALER"]).default("INDIVIDUAL"),
  brandName: z.string().trim().min(2).max(60),
  modelName: z.string().trim().min(2).max(80),
  bodyType: z.string().trim().min(2).max(50),
  year: z.number().int().min(1995).max(2027),
  price: z.number().int().min(10000).max(50000000),
  kmDriven: z.number().int().min(0).max(2000000),
  owners: z.number().int().min(1).max(10).default(1),
  fuel: z.string().trim().min(2).max(30),
  transmission: z.string().trim().min(2).max(30).default("Manual"),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  sellerName: z.string().trim().min(2).max(80),
  sellerPhone: z.string().trim().min(8).max(15),
  description: z.string().trim().max(1000).optional(),
});

export async function GET(req: NextRequest) {
  const features = await getSetting("features");
  if (!features.usedMarketplace) {
    return NextResponse.json({ listings: [] });
  }
  const ip = getClientIp(req);
  const rl = await checkRateLimit({ key: `used-get:ip:${ip}`, limit: 60, windowSec: 60 });
  if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

  const type = req.nextUrl.searchParams.get("type");
  const city = req.nextUrl.searchParams.get("city");
  const validType = type && ["CAR", "BIKE", "TRUCK", "AUTO", "BUS"].includes(type) ? (type as "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS") : undefined;

  const listings = await prisma.usedVehicleListing.findMany({
    where: {
      status: "PUBLISHED",
      ...(validType ? { type: validType } : {}),
      ...(city ? { city: { contains: city, mode: "insensitive" } } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 48,
    // Public list: never expose raw seller phone / full contact PII.
    select: {
      id: true,
      type: true,
      brandName: true,
      modelName: true,
      bodyType: true,
      year: true,
      price: true,
      kmDriven: true,
      owners: true,
      fuel: true,
      transmission: true,
      city: true,
      state: true,
      sellerName: true,
      description: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return NextResponse.json({
    listings: listings.map((l) => ({
      ...l,
      sellerPhone: null as string | null,
      contactAvailable: true,
    })),
  });
}

export async function POST(req: NextRequest) {
  try {
    const features = await getSetting("features");
    if (!features.usedMarketplace || !features.usedPublicUploads) {
      return NextResponse.json({ error: "Used-vehicle submissions are not open yet." }, { status: 403 });
    }
    const ip = getClientIp(req);
    const rl = await checkRateLimit({ key: `used:ip:${ip}`, limit: 5, windowSec: 3600 });
    if (!rl.ok) return rateLimitResponse(rl.retryAfterSec);

    const body = await req.json();
    const parsed = CreateUsedSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid listing details", issues: parsed.error.flatten() }, { status: 400 });
    }
    const created = await prisma.usedVehicleListing.create({
      data: {
        ...parsed.data,
        status: "DRAFT",
      },
    });
    return NextResponse.json({ id: created.id, status: created.status, message: "Submitted for moderation" }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to submit used vehicle listing" }, { status: 500 });
  }
}

