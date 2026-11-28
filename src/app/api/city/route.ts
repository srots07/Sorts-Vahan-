import { NextRequest, NextResponse } from "next/server";
import { CITY_COOKIE } from "@/lib/city";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const slug = typeof body.citySlug === "string" ? body.citySlug : "mumbai";
  const res = NextResponse.json({ ok: true, citySlug: slug });
  res.cookies.set(CITY_COOKIE, slug, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  return res;
}

