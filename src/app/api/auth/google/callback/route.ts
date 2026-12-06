import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { assignUserRoleIfExists, createCustomerSession, passwordlessBlocked, STAFF_PASSWORDLESS_MESSAGE } from "@/lib/email-otp";

export async function GET(req: NextRequest) {
  const ipLimit = await checkRateLimit({ key: `google-callback:ip:${getClientIp(req)}`, limit: 60, windowSec: 60 });
  if (!ipLimit.ok) return rateLimitResponse(ipLimit.retryAfterSec);

  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return NextResponse.redirect(new URL("/login?error=Google+Sign-In+not+configured", req.url));
  }

  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const savedState = req.cookies.get("gh_oauth_state")?.value;

  if (!code || !state || !savedState || state !== savedState) {
    return NextResponse.redirect(new URL("/login?error=Invalid+Google+OAuth+state", req.url));
  }

  const redirectUri = `${req.nextUrl.origin}/api/auth/google/callback`;
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(new URL("/login?error=Google+token+exchange+failed", req.url));
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string };
  if (!tokenData.access_token) {
    return NextResponse.redirect(new URL("/login?error=Google+access+token+missing", req.url));
  }

  const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  if (!profileRes.ok) {
    return NextResponse.redirect(new URL("/login?error=Could+not+load+Google+profile", req.url));
  }

  const profile = (await profileRes.json()) as {
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };

  if (!profile.email || profile.email_verified !== true) {
    return NextResponse.redirect(new URL("/login?error=Verified+Google+email+required", req.url));
  }

  const email = profile.email.toLowerCase();
  let user = await prisma.user.findUnique({ where: { email } });
  if (user && passwordlessBlocked(user.role)) {
    const res = NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(STAFF_PASSWORDLESS_MESSAGE)}`, req.url));
    res.cookies.delete("gh_oauth_state");
    return res;
  }
  if (!user) {
    user = await prisma.user.create({
      data: {
        email,
        name: profile.name ?? email.split("@")[0],
        avatarUrl: profile.picture ?? null,
        role: "USER",
        emailVerifiedAt: new Date(),
        notificationPrefs: { transactional: true, priceAlerts: false, newsletter: false },
      },
    });
    await assignUserRoleIfExists(user.id, "USER");
  } else {
    user = await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerifiedAt: user.emailVerifiedAt ?? new Date(),
        avatarUrl: user.avatarUrl ?? profile.picture ?? null,
      },
    });
  }

  if (user.status !== "ACTIVE") {
    return NextResponse.redirect(new URL("/login?error=Account+is+suspended", req.url));
  }

  const session = await createCustomerSession(user, req);
  const res = NextResponse.redirect(new URL("/account", req.url));
  res.cookies.delete("gh_oauth_state");
  res.cookies.set(session.cookieName, session.token, session.cookieOptions);
  return res;
}

