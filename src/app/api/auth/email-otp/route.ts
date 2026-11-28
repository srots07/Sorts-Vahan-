import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  sendEmailOtp,
  verifyEmailOtp,
  assignUserRoleIfExists,
  createCustomerSession,
  type EmailOtpPurpose,
} from "@/lib/email-otp";

const ALLOWED_PURPOSES = new Set<EmailOtpPurpose>(["LOGIN", "RESET_PASSWORD", "EMAIL_VERIFY"]);

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    action?: string;
    email?: string;
    code?: string;
    purpose?: string;
  };

  const email = (body.email ?? "").trim().toLowerCase();
  const purpose = (ALLOWED_PURPOSES.has(body.purpose as EmailOtpPurpose)
    ? body.purpose
    : "LOGIN") as EmailOtpPurpose;

  if (body.action === "send") {
    const origin = req.nextUrl.origin;
    const res = await sendEmailOtp(email, purpose, origin);
    if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.status });
    return NextResponse.json({ ok: true, devCode: res.devCode });
  }

  if (body.action === "verify") {
    const verified = await verifyEmailOtp(email, purpose, body.code ?? "");
    if (!verified.ok) return NextResponse.json({ error: verified.error }, { status: verified.status });

    if (purpose === "RESET_PASSWORD") {
      return NextResponse.json({ ok: true, verified: true });
    }

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          name: email.split("@")[0],
          role: "USER",
          emailVerifiedAt: new Date(),
          notificationPrefs: { transactional: true, priceAlerts: false, newsletter: false },
        },
      });
      await assignUserRoleIfExists(user.id, "USER");
    } else if (!user.emailVerifiedAt) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: { emailVerifiedAt: new Date() },
      });
    }

    if (user.status !== "ACTIVE") {
      return NextResponse.json({ error: "This account is currently suspended or inactive." }, { status: 403 });
    }

    const session = await createCustomerSession(user, req);
    const res = NextResponse.json({
      ok: true,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
    res.cookies.set(session.cookieName, session.token, session.cookieOptions);
    return res;
  }

  return NextResponse.json({ error: "Invalid action. Use 'send' or 'verify'." }, { status: 400 });
}

export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase() ?? "";
  const code = req.nextUrl.searchParams.get("code")?.trim() ?? "";

  const verified = await verifyEmailOtp(email, "LOGIN", code);
  if (!verified.ok) {
    return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(verified.error)}`, req.url));
  }

  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    user = await prisma.user.create({
      data: {
        email,
        name: email.split("@")[0],
        role: "USER",
        emailVerifiedAt: new Date(),
        notificationPrefs: { transactional: true, priceAlerts: false, newsletter: false },
      },
    });
    await assignUserRoleIfExists(user.id, "USER");
  } else if (!user.emailVerifiedAt) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { emailVerifiedAt: new Date() },
    });
  }

  if (user.status !== "ACTIVE") {
    return NextResponse.redirect(new URL("/login?error=Account+is+suspended", req.url));
  }

  const session = await createCustomerSession(user, req);
  const res = NextResponse.redirect(new URL("/account", req.url));
  res.cookies.set(session.cookieName, session.token, session.cookieOptions);
  return res;
}

