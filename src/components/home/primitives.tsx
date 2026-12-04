import Link from "next/link";
import { SmartImage } from "@/components/SmartImage";
import { ModelThumb } from "@/components/ModelThumb";
import { formatPriceRange } from "@/lib/utils";
import type { HomeCard } from "@/lib/home-data";
import { t, type Locale } from "@/lib/i18n";
import { TiltCard } from "./TiltCard";

/** Rounded 24px panel with 24px padding; sections fade up on scroll (CSS only). */
export function Panel({
  id,
  labelledBy,
  className = "",
  children,
}: {
  id?: string;
  labelledBy?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={labelledBy} className={`reveal cv-auto rounded-[24px] bg-surface border border-border p-4 sm:p-6 ${className}`}>
      {children}
    </section>
  );
}

export function SectionTitle({ id, children, right }: { id?: string; children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 id={id} className="font-display font-extrabold text-xl sm:text-2xl">
        {children}
      </h2>
      {right}
    </div>
  );
}

/** Group heading with the 4px violet→blue accent bar. */
export function GroupTitle({ children, icon }: { children: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <h3 className="flex items-center gap-2.5 font-display font-bold text-base sm:text-lg">
      <span className="w-1 h-6 rounded-full" style={{ backgroundImage: "linear-gradient(180deg,#5A12D4,#1B3FC4)" }} aria-hidden="true" />
      {icon}
      {children}
    </h3>
  );
}

/** Fixed-width rail item wrapper (keeps rails layout-stable). */
export function RailItem({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return <div className={`snap-start shrink-0 ${wide ? "w-[78vw] sm:w-[300px]" : "w-[68vw] sm:w-[260px]"}`}>{children}</div>;
}

export function VehicleCard({
  card,
  footer,
  priority = false,
  badge,
  locale = "en",
}: {
  card: HomeCard;
  footer?: React.ReactNode;
  priority?: boolean;
  badge?: React.ReactNode;
  locale?: Locale;
}) {
  return (
    <TiltCard className="h-full rounded-[18px] border border-border bg-surface-2/60 overflow-hidden flex flex-col">
      <Link href={card.href} className="block">
        <div className="card-media relative aspect-[16/10] overflow-hidden bg-surface-2">
          <ModelThumb image={card.image} brandLogo={card.brandLogo} brandName={card.brandName} alt={`${card.brandName} ${card.name}`} sizes="(min-width:640px) 300px, 78vw" priority={priority} />
          {badge && <div className="absolute top-2.5 left-2.5">{badge}</div>}
        </div>
        <div className="px-4 pt-3">
          <div className="text-[11px] font-semibold text-muted">{card.brandName}</div>
          <div className="font-display font-bold text-base leading-tight truncate">{card.name}</div>
          <div className="mt-1 font-semibold text-sm tabular-nums">
            {card.priceBasis === "NONE" ? t(locale, "priceComingSoon") : formatPriceRange(card.priceMin, card.priceMax)}
            {card.priceBasis === "EXPECTED" && <span className="ml-1 text-[11px] font-medium text-muted">{t(locale, "expected")}</span>}
            {card.priceBasis === "EX_SHOWROOM" && <span className="ml-1 text-[11px] font-medium text-muted">{t(locale, "exShowroomLower")}</span>}
          </div>
          {card.priceNote && <div className="text-[11px] text-warning font-medium">{card.priceNote}</div>}
        </div>
      </Link>
      {footer && <div className="px-4 pb-4 pt-2 mt-auto">{footer}</div>}
      {!footer && <div className="pb-4" />}
    </TiltCard>
  );
}

/** Small pill: round thumbnail + name. */
export function ThumbPill({ href, image, name, badge }: { href: string; image: string; name: string; badge?: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="snap-start shrink-0 inline-flex items-center gap-2 h-11 pl-1.5 pr-4 rounded-full border border-border bg-surface-2/60 hover:border-accent/60 transition text-sm font-semibold whitespace-nowrap"
    >
      <span className="relative h-8 w-8 rounded-full overflow-hidden bg-surface-2 shrink-0">
        <SmartImage src={image} alt="" width={64} height={64} className="w-full h-full object-cover" />
      </span>
      {name}
      {badge}
    </Link>
  );
}

/** Neutral "Ad" badge for sponsored items. */
export function AdBadge() {
  return (
    <span className="rounded-md bg-surface border border-border px-1.5 py-px text-[10px] font-bold uppercase tracking-wide text-muted" aria-label="Advertisement">
      Ad
    </span>
  );
}

/* ---------------- Skeletons (same footprint as real content → no layout shift) ---------------- */

export function CardRailSkeleton({ count = 4, title = true }: { count?: number; title?: boolean }) {
  return (
    <div aria-hidden="true">
      {title && <div className="skeleton h-7 w-56 rounded-full mb-4" />}
      <div className="flex gap-4 overflow-hidden py-2">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="shrink-0 w-[68vw] sm:w-[260px] rounded-[18px] border border-border overflow-hidden">
            <div className="skeleton aspect-[16/10]" />
            <div className="p-4 space-y-2">
              <div className="skeleton h-3 w-16 rounded" />
              <div className="skeleton h-4 w-32 rounded" />
              <div className="skeleton h-4 w-40 rounded" />
              <div className="skeleton h-3 w-24 rounded mt-3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PillRailSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="flex gap-3 overflow-hidden py-2" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="skeleton shrink-0 h-11 w-40 rounded-full" />
      ))}
    </div>
  );
}

export function PanelSkeleton({ height = 420 }: { height?: number }) {
  return (
    <div className="rounded-[24px] border border-border bg-surface p-6" style={{ minHeight: height }} aria-hidden="true">
      <CardRailSkeleton />
    </div>
  );
}
