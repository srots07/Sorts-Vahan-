import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getSetting } from "@/lib/settings";
import { HERO_EDITORS } from "@/lib/hero-slides-admin";
import { AdminSettings } from "@/components/admin/AdminSettings";
import { HeroSlidesManager } from "@/components/admin/HeroSlidesManager";

export const metadata = { title: "Site settings" };

export default async function AdminSettingsPage() {
  const session = await getSession();
  if (!session) redirect("/login?next=/admin/settings");
  if (!HERO_EDITORS.includes(session.role)) redirect("/admin");

  const [slides, budgets, social] = await Promise.all([
    prisma.heroSlide.findMany({ orderBy: [{ order: "asc" }, { createdAt: "asc" }] }),
    getSetting("budgets"),
    getSetting("social"),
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
      <AdminSettings budgets={budgets} social={social} />
    </div>
  );
}
