import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession, isAdminRole, isAllowedAdminEmail, isTwoFaValid, REQUIRE_ADMIN_2FA } from "@/lib/auth";
import { getUserPermissions } from "@/lib/rbac";
import { getSetting } from "@/lib/settings";
import { HERO_PERMISSION } from "@/lib/hero-slides-admin";
import { AdminSettings } from "@/components/admin/AdminSettings";
import { HeroSlidesManager } from "@/components/admin/HeroSlidesManager";

export const metadata = { title: "Site settings" };
export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await getSession();
  if (!session || !isAdminRole(session.role) || !isAllowedAdminEmail(session.email)) redirect("/login?next=/admin/settings");
  if (REQUIRE_ADMIN_2FA && !isTwoFaValid(session)) redirect("/admin/setup-2fa");

  // Hero slides are content (content.manage); budgets and social links are site settings (settings.manage).
  const permissions = new Set(await getUserPermissions(session.userId));
  const canHero = permissions.has(HERO_PERMISSION);
  const canSettings = permissions.has("settings.manage");
  if (!canHero && !canSettings) redirect("/admin");

  const [slides, budgets, social, features] = await Promise.all([
    canHero ? prisma.heroSlide.findMany({ orderBy: [{ order: "asc" }, { createdAt: "asc" }] }) : Promise.resolve([]),
    getSetting("budgets"),
    getSetting("social"),
    getSetting("features"),
  ]);
  // eslint-disable-next-line react-hooks/purity -- request-time page; "now" decides Live / Scheduled labels
  const now = Date.now();

  return (
    <div className="container-sv py-8 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display font-extrabold text-2xl">Site settings</h1>
        <Link href="/admin" className="text-sm font-semibold text-accent">
          ← Back to dashboard
        </Link>
      </div>
      {canHero && (
        <HeroSlidesManager
          now={now}
          slides={slides.map((s) => ({
            id: s.id,
            imageDesktop: s.imageDesktop,
            imageMobile: s.imageMobile,
            videoUrl: s.videoUrl,
            alt: s.alt,
            headline: s.headline,
            subheadline: s.subheadline,
            ctaLabel: s.ctaLabel,
            link: s.link,
            order: s.order,
            active: s.active,
            startsAt: s.startsAt?.toISOString() ?? null,
            endsAt: s.endsAt?.toISOString() ?? null,
          }))}
        />
      )}
      {canSettings && <AdminSettings budgets={budgets} social={social} features={features} />}
    </div>
  );
}
