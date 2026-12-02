import { NextResponse, type NextRequest } from "next/server";
import { verifySession, isAdminRole, isAllowedAdminEmail, isTwoFaValid, REQUIRE_ADMIN_2FA, SESSION_COOKIE } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/admin")) {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const session = token ? await verifySession(token) : null;
    if (!session || !isAdminRole(session.role)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (!isAllowedAdminEmail(session.email)) {
      return NextResponse.json({ error: "Forbidden: email not in ADMIN_EMAILS allowlist." }, { status: 403 });
    }
    if (REQUIRE_ADMIN_2FA && !isTwoFaValid(session) && pathname !== "/api/admin/profile") {
      return NextResponse.json({ error: "Finish two-factor setup before accessing admin APIs." }, { status: 403 });
    }
  }

  if (pathname.startsWith("/admin")) {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const session = token ? await verifySession(token) : null;
    if (!session || !isAdminRole(session.role) || !isAllowedAdminEmail(session.email)) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (!REQUIRE_ADMIN_2FA && pathname === "/admin/setup-2fa") {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    if (REQUIRE_ADMIN_2FA && !isTwoFaValid(session) && pathname !== "/admin/setup-2fa") {
      return NextResponse.redirect(new URL("/admin/setup-2fa", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
