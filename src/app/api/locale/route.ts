import { NextRequest, NextResponse } from "next/server";
import { LOCALE_COOKIE } from "@/lib/city";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const locale = body.locale === "hi" ? "hi" : "en";
  const res = NextResponse.json({ ok: true, locale });
  res.cookies.set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  return res;
}

