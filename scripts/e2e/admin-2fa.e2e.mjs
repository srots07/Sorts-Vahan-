// E2E: verify that a password-only admin session (without 2FA verified) gets HTTP 403 on EVERY /api/admin/* route.
//   node --env-file=.env scripts/e2e/admin-2fa.e2e.mjs [baseUrl]   (default http://localhost:3000)

import { SignJWT } from "jose";
import { RUN, check, finish, onCleanup, prisma } from "./lib.mjs";

const BASE = process.argv[2] || "http://localhost:3000";
const SECRET = new TextEncoder().encode(process.env.AUTH_SECRET || "sorts-vahan-dev-auth-secret-change-in-production-0000");

const ROUTES = [
  { method: "GET", path: "/api/admin/ads" },
  { method: "POST", path: "/api/admin/ads", body: {} },
  { method: "GET", path: "/api/admin/brands" },
  { method: "POST", path: "/api/admin/brands", body: {} },
  { method: "GET", path: "/api/admin/catalog" },
  { method: "POST", path: "/api/admin/catalog", body: {} },
  { method: "GET", path: "/api/admin/catalog/import" },
  { method: "POST", path: "/api/admin/catalog/import", body: {} },
  { method: "GET", path: "/api/admin/content" },
  { method: "POST", path: "/api/admin/content", body: {} },
  { method: "GET", path: "/api/admin/hero-slides" },
  { method: "POST", path: "/api/admin/hero-slides", body: {} },
  { method: "PUT", path: "/api/admin/hero-slides/test-id", body: {} },
  { method: "DELETE", path: "/api/admin/hero-slides/test-id" },
  { method: "GET", path: "/api/admin/moderation" },
  { method: "PATCH", path: "/api/admin/moderation", body: {} },
  { method: "POST", path: "/api/admin/pricing/dealer-confirmed", body: {} },
  { method: "POST", path: "/api/admin/pricing/import", body: {} },
  { method: "POST", path: "/api/admin/pricing/rtos", body: {} },
  { method: "POST", path: "/api/admin/pricing/rules", body: {} },
  { method: "GET", path: "/api/admin/profile" },
  { method: "PATCH", path: "/api/admin/profile", body: { action: "updateProfile", name: "Hacker" } },
  { method: "GET", path: "/api/admin/settings" },
  { method: "PATCH", path: "/api/admin/settings", body: {} },
  { method: "GET", path: "/api/admin/users" },
  { method: "POST", path: "/api/admin/users", body: {} },
  { method: "GET", path: "/api/admin/vehicles" },
  { method: "POST", path: "/api/admin/vehicles", body: {} },
  { method: "POST", path: "/api/admin/vehicles/publish", body: { ids: ["x"] } },
];

async function run() {
  const email = `e2e-pwonly-${RUN}@sortsvahan.local`;
  const user = await prisma.user.create({
    data: {
      email,
      name: "E2E Password Only Admin",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      twoFaEnabled: false,
    },
  });

  onCleanup("delete e2e password-only user", () => prisma.user.delete({ where: { id: user.id } }).catch(() => {}));

  const token = await new SignJWT({
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    twoFaVerified: false,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("1h")
    .sign(SECRET);

  for (const r of ROUTES) {
    const res = await fetch(`${BASE}${r.path}`, {
      method: r.method,
      headers: {
        Cookie: `gh_session=${token}`,
        ...(r.body ? { "Content-Type": "application/json" } : {}),
      },
      ...(r.body ? { body: JSON.stringify(r.body) } : {}),
    });
    check(res.status === 403, `${r.method} ${r.path} returns 403 for password-only session`, `got ${res.status}`);
  }
}

run().finally(finish);

