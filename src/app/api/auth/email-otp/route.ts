import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/modules/pricing/server/http";
import {
  sendEmailOtp,
  verifyEmailOtp,
  assignUserRoleIfExists,
  createCustomerSession,
  passwordlessBlocked,
  STAFF_PASSWORDLESS_MESSAGE,
  type EmailOtpPurpose,
} from "@/lib/email-otp";

const ALLOWED_PURPOSES = new Set<EmailOtpPurpose>(["LOGIN", "RESET_PASSWORD", "EMAIL_VERIFY"]);

type SignInResult =
  | { ok: true; user: { id: string; name: string; email: string; role: string }; session: Awaited<ReturnType<typeof createCustomerSession>> }
  | { ok: false; error: string; status: number };

/** After a valid email code: find or create the customer and open a session (never for staff accounts). */
async function signInWithVerifiedEmail(email: string, req: NextRequest): Promise<SignInResult> {
  let user = await prisma.user.findUnique({ where: { email } });

  if (user && passwordlessBlocked(user.role)) {
    return { ok: false, error: STAFF_PASSWORDLESS_MESSAGE, status: 403 };
  }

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
    return { ok: false, error: "This account is currently suspended or inactive.", status: 403 };
  }

  const session = await createCustomerSession(user, req);
  return { ok: true, user: { id: user.id, name: user.name, email: user.email, role: user.role }, session };
}

export async function POST(req: NextRequest) {
  // Per-IP limit (account lockouts and OTP limits only protect one account/email at a time).
  const limited = await rateLimit(req, "email-otp", 15, 600);
  if (limited) return limited;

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
    // Password-reset codes are checked (and used up) by /api/auth/reset-password itself.
    if (purpose === "RESET_PASSWORD") {
      return NextResponse.json({ error: "Use the reset-password form to set a new password." }, { status: 400 });
    }

    const verified = await verifyEmailOtp(email, purpose, body.code ?? "");
    if (!verified.ok) return NextResponse.json({ error: verified.error }, { status: verified.status });

    const result = await signInWithVerifiedEmail(email, req);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });

    const res = NextResponse.json({ ok: true, user: result.user });
    res.cookies.set(result.session.cookieName, result.session.token, result.session.cookieOptions);
    return res;
  }

  return NextResponse.json({ error: "Invalid action. Use 'send' or 'verify'." }, { status: 400 });
}

/** Magic link from the sign-in email. */
export async function GET(req: NextRequest) {
  const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase() ?? "";
  const code = req.nextUrl.searchParams.get("code")?.trim() ?? "";

  const verified = await verifyEmailOtp(email, "LOGIN", code);
  if (!verified.ok) {
    return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(verified.error)}`, req.url));
  }

  const result = await signInWithVerifiedEmail(email, req);
  if (!result.ok) {
    return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(result.error)}`, req.url));
  }

  const res = NextResponse.redirect(new URL("/account", req.url));
  res.cookies.set(result.session.cookieName, result.session.token, result.session.cookieOptions);
  return res;
}
