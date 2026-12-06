import Link from "next/link";
import { ArrowRight, Newspaper, PlayCircle, Scale, TrendingUp, Zap } from "lucide-react";
import { getHomeContext, getTrendingModels, type HomeCard } from "@/lib/home-data";
import { getActiveBrands, getLiveArticles, type ArticleListItem, type CatalogModel } from "@/lib/catalog";
import type { AdPlacement } from "@prisma/client";
import { getTargetedAd } from "@/lib/queries";
import { getSetting, matchesRule, type BudgetGroup } from "@/lib/settings";
import { t, type Locale } from "@/lib/i18n";
import { formatCount, getBrandUrl } from "@/lib/utils";
import { AdSlot } from "@/components/AdSlot";
import { SmartImage } from "@/components/SmartImage";
import { Rail } from "./Rail";
import { CardRail } from "./CardRail";
import { Tabs, type TabItem } from "./Tabs";
import { TiltCard } from "./TiltCard";
import { GroupTitle, Panel, SectionTitle, ThumbPill } from "./primitives";
import { PersonalRails } from "./PersonalRails";
import { SponsoredPill } from "./SponsoredPill";
import { CityQuickPick } from "./CityQuickPick";

/** Full-width sponsored banner for the home feed. */
export async function HomeAdBanner({
  placement,
}: {
  placement: Extract<AdPlacement, "HOME_BANNER_TOP" | "HOME_BANNER_MID" | "HOME_BANNER_BOTTOM">;
}) {
  const { city } = await getHomeContext();
  const ad = await getTargetedAd(placement, { citySlug: city.slug });
  if (!ad) return null;
  return <AdSlot ad={ad} page="/" citySlug={city.slug} variant="banner" />;
}

const fmtDate = (ms: number) => new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function articleHref(a: { kind: string; slug: string }) {
  return a.kind === "EXPERT_REVIEW" ? `/expert-reviews/${a.slug}` : a.kind === "VIDEO" ? `/videos/${a.slug}` : `/news/${a.slug}`;
}

function EmptyRail({ children }: { children: React.ReactNode }) {
  return <p className="rounded-[18px] border border-dashed border-border px-4 py-10 text-center text-sm text-muted">{children}</p>;
}

/* ================================================================== */
/* 2. Personal panel                                                   */
/* ================================================================== */

export async function PersonalPanel({ locale }: { locale: Locale }) {
  const [{ city, card }, trending, articles, ad] = await Promise.all([
    getHomeContext(),
    getTrendingModels(12),
    getLiveArticles(),
    (async () => getTargetedAd("HOME_RAIL", { citySlug: (await getHomeContext()).city.slug }))(),
  ]);
  const news = articles.filter((a) => a.kind === "NEWS").slice(0, 3);

  return (
    <Panel labelledBy="personal-title" className="space-y-7">
      <h2 id="personal-title" className="sr-only">
        For you
      </h2>
      <PersonalRails />

      <div className="space-y-3">
        <GroupTitle icon={<TrendingUp className="w-4 h-4 text-accent" aria-hidden="true" />}>{t(locale, "trending")}</GroupTitle>
        <Rail label="Trending" itemGap="gap-2">
          {ad && <SponsoredPill ad={ad} citySlug={city.slug} />}
          {trending.map((m) => {
            const c = card(m);
            return <ThumbPill key={c.id} href={c.href} image={c.image} name={`${c.brandName} ${c.name}`} />;
          })}
        </Rail>
      </div>

      <div className="space-y-3">
        <GroupTitle icon={<Newspaper className="w-4 h-4 text-accent" aria-hidden="true" />}>{t(locale, "trendingNews")}</GroupTitle>
        <Rail label="Trending news">
          {news.map((a) => (
            <div key={a.id} className="snap-start shrink-0 w-[78vw] sm:w-[280px]">
              <TiltCard className="h-full rounded-[18px] border border-border bg-surface-2/60 overflow-hidden">
                <Link href={articleHref(a)} className="flex h-full flex-col">
                  <div className="card-media aspect-[16/9] overflow-hidden">
                    <SmartImage src={a.coverUrl} alt="" width={560} height={315} sizes="(min-width:640px) 280px, 78vw" className="w-full h-full object-cover" />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <h4 className="font-display font-bold text-sm leading-snug line-clamp-2">{a.title}</h4>
                    <p className="text-[11px] text-muted">{fmtDate(a.publishAtMs)}</p>
                  </div>
                </Link>
              </TiltCard>
            </div>
          ))}
          <div className="snap-start shrink-0 w-[60vw] sm:w-[200px]">
            <Link href="/news" className="h-full min-h-[220px] rounded-[18px] border border-border bg-surface-2/60 flex flex-col items-center justify-center gap-2 text-sm font-bold text-accent hover:border-accent">
              <span className="h-12 w-12 rounded-full bg-accent-soft inline-flex items-center justify-center">
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </span>
              {t(locale, "viewAllNews")}
            </Link>
          </div>
        </Rail>
      </div>
    </Panel>
  );
}

/* ================================================================== */
/* 3. Popular by budget                                                */
/* ================================================================== */

function inRange(m: CatalogModel, min: number, max: number | null) {
  const p = m.variants[0]?.exShowroomPrice;
  return p !== undefined && p >= min && (max === null || p <= max);
}

function BudgetGroupBlock({ group, models, card }: { group: BudgetGroup; models: CatalogModel[]; card: (m: CatalogModel) => HomeCard }) {
  const pillTabs = (rangeModels: CatalogModel[], key: string): TabItem[] =>
    group.pills.map((p) => {
      const cards = rangeModels.filter((m) => matchesRule(m, p.match)).slice(0, 8).map(card);
      return { id: `${key}-${p.label}`, label: p.label, content: <CardRail label={`${group.label} · ${p.label}`} cards={cards} /> };
    });

  const forRange = (r: BudgetGroup["ranges"][number]) => models.filter((m) => inRange(m, r.min, r.max));

  return (
    <div className="space-y-3">
      <GroupTitle>{group.label}</GroupTitle>
      {group.ranges.length > 1 ? (
        <Tabs
          variant="underline"
          label={`${group.label} price ranges`}
          items={group.ranges.map((r) => ({
            id: r.label,
            label: r.label,
            content: <Tabs variant="pill" label={`${r.label} body types`} items={pillTabs(forRange(r), r.label)} />,
          }))}
        />
      ) : (
        <Tabs variant="pill" label={`${group.label} body types`} items={pillTabs(forRange(group.ranges[0]), group.id)} />
      )}
    </div>
  );
}

export async function PopularByBudget({ locale }: { locale: Locale }) {
  const [{ catalog, card }, budgets] = await Promise.all([getHomeContext(), getSetting("budgets")]);
  const launched = catalog.filter((m) => m.status === "LAUNCHED");
  const pane = (type: "CAR" | "BIKE") => (
    <div className="space-y-8">
      {budgets[type].map((g) => (
        <BudgetGroupBlock key={g.id} group={g} models={launched.filter((m) => m.type === type)} card={card} />
      ))}
    </div>
  );
  const truckModels = launched.filter((m) => m.type === "TRUCK");
  const autoModels = launched.filter((m) => m.type === "AUTO");
  const truckPane = (
    <div className="space-y-8">
      {[
        { label: "Mini Trucks & Pickups (Under ₹10 Lakh)", list: truckModels.filter((m) => (m.variants[0]?.exShowroomPrice ?? 0) <= 1_000_000) },
        { label: "LCVs & Intermediate Trucks (₹10–25 Lakh)", list: truckModels.filter((m) => { const p = m.variants[0]?.exShowroomPrice ?? 0; return p > 1_000_000 && p <= 2_500_000; }) },
        { label: "Medium & Heavy-Duty Trucks (Above ₹25 Lakh)", list: truckModels.filter((m) => (m.variants[0]?.exShowroomPrice ?? 0) > 2_500_000) },
      ]
        .filter((g) => g.list.length > 0)
        .map((g) => (
          <div key={g.label} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base sm:text-lg">{g.label}</h3>
              <Link href="/new-trucks" className="text-xs font-semibold text-accent hover:underline">
                View all trucks →
              </Link>
            </div>
            <CardRail label={g.label} cards={g.list.map(card)} />
          </div>
        ))}
    </div>
  );
  const autoPane = (
    <div className="space-y-8">
      {[
        { label: "Passenger & Cargo Autos (Under ₹2.8 Lakh)", list: autoModels.filter((m) => (m.variants[0]?.exShowroomPrice ?? 0) <= 280_000) },
        { label: "EV Auto Rickshaws & High-Payload Cargo (Above ₹2.8 Lakh)", list: autoModels.filter((m) => (m.variants[0]?.exShowroomPrice ?? 0) > 280_000) },
      ]
        .filter((g) => g.list.length > 0)
        .map((g) => (
          <div key={g.label} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-bold text-base sm:text-lg">{g.label}</h3>
              <Link href="/new-autos" className="text-xs font-semibold text-accent hover:underline">
                View all autos →
              </Link>
            </div>
            <CardRail label={g.label} cards={g.list.map(card)} />
          </div>
        ))}
    </div>
  );
  return (
    <Panel labelledBy="budget-title">
      <Tabs
        variant="segmented"
        label="Vehicle type"
        headerSlot={<SectionTitle id="budget-title">{t(locale, "popularByBudget")}</SectionTitle>}
        items={[
          { id: "CAR", label: t(locale, "cars"), content: pane("CAR") },
          { id: "BIKE", label: t(locale, "bikes"), content: pane("BIKE") },
          { id: "TRUCK", label: t(locale, "trucks"), content: truckPane },
          { id: "AUTO", label: t(locale, "autoThreeWheel"), content: autoPane },
        ]}
      />
    </Panel>
  );
}

/* ================================================================== */
/* 4. Offers on popular models                                         */
/* ================================================================== */

export async function OffersSection({ locale }: { locale: Locale }) {
  const [{ card }, trending] = await Promise.all([getHomeContext(), getTrendingModels(10)]);
  const cards = trending.map(card);
  return (
    <Panel labelledBy="offers-title" className="space-y-4">
      <SectionTitle id="offers-title">{t(locale, "offersTitle")}</SectionTitle>
      <CardRail label="Offers on popular models" cards={cards} footer="offers" />
    </Panel>
  );
}

/* ================================================================== */
/* 5. Upcoming & just launched                                         */
/* ================================================================== */

/** Upcoming (soonest first) and launched in the last 120 days (newest first). */
function launchLists(catalog: CatalogModel[]) {
  const now = Date.now();
  const upcoming = catalog
    .filter((m) => m.status === "UPCOMING")
    .sort((a, b) => (a.launchDateMs ?? Infinity) - (b.launchDateMs ?? Infinity))
    .slice(0, 10);
  const launched = catalog
    .filter((m) => m.status === "LAUNCHED" && m.launchDateMs && m.launchDateMs <= now && now - m.launchDateMs < 120 * 86_400_000)
    .sort((a, b) => (b.launchDateMs ?? 0) - (a.launchDateMs ?? 0))
    .slice(0, 10);
  return { upcoming, launched };
}

export async function UpcomingSection({ locale }: { locale: Locale }) {
  const { catalog, card } = await getHomeContext();
  const lists = launchLists(catalog);
  const upcoming = lists.upcoming.map(card);
  const launched = lists.launched.map(card);


  return (
    <Panel labelledBy="upcoming-title">
      <Tabs
        variant="pill"
        label="Launches"
        headerSlot={<SectionTitle id="upcoming-title">{t(locale, "upcomingLaunched")}</SectionTitle>}
        items={[
          { id: "upcoming", label: `${t(locale, "upcoming")} (${upcoming.length})`, content: <CardRail label="Upcoming" cards={upcoming} footer="upcoming" /> },
          { id: "launched", label: `${t(locale, "justLaunched")} (${launched.length})`, content: <CardRail label="Just launched" cards={launched} footer="launched" /> },
        ]}
      />
    </Panel>
  );
}

/* ================================================================== */
/* 6. By fuel type                                                     */
/* ================================================================== */

export async function FuelSection({ locale }: { locale: Locale }) {
  const { catalog, card } = await getHomeContext();
  const launched = catalog.filter((m) => m.status === "LAUNCHED");
  const has = (m: CatalogModel, fuel: string) => m.fuels.some((f) => f.toLowerCase() === fuel);
  const isScooter = (m: CatalogModel) => /scooter/i.test(m.bodyType) || /scooter/i.test(m.segment);
  const hi = locale === "hi";
  const groups = [
    { id: "ev-cars", label: hi ? "इलेक्ट्रिक कारें" : "Electric cars", list: launched.filter((m) => m.type === "CAR" && has(m, "electric")) },
    { id: "hybrid", label: hi ? "हाइब्रिड" : "Hybrid", list: launched.filter((m) => m.type === "CAR" && has(m, "hybrid")) },
    { id: "cng", label: hi ? "सीएनजी" : "CNG", list: launched.filter((m) => m.type === "CAR" && has(m, "cng")) },
    { id: "ev-scooters", label: hi ? "इलेक्ट्रिक स्कूटर" : "Electric scooters", list: launched.filter((m) => m.type === "BIKE" && has(m, "electric") && isScooter(m)) },
    { id: "ev-bikes", label: hi ? "इलेक्ट्रिक बाइक्स" : "Electric bikes", list: launched.filter((m) => m.type === "BIKE" && has(m, "electric") && !isScooter(m)) },
    { id: "ev-autos", label: hi ? "इलेक्ट्रिक ऑटो" : "Electric autos", list: launched.filter((m) => m.type === "AUTO" && has(m, "electric")) },
    { id: "cng-autos", label: hi ? "सीएनजी ऑटो" : "CNG autos", list: launched.filter((m) => m.type === "AUTO" && has(m, "cng")) },
  ].filter((g) => g.list.length > 0); // a fuel tab appears as soon as the catalogue has a model for it

  if (groups.length === 0) return null;
  return (
    <Panel labelledBy="fuel-title">
      <Tabs
        variant="pill"
        label="Fuel type"
        headerSlot={
          <SectionTitle id="fuel-title">
            <span className="inline-flex items-center gap-2">
              <Zap className="w-5 h-5 text-accent" aria-hidden="true" /> {t(locale, "byFuel")}
            </span>
          </SectionTitle>
        }
        items={groups.map((g) => ({ id: g.id, label: g.label, content: <CardRail label={g.label} cards={g.list.slice(0, 10).map(card)} /> }))}
      />
    </Panel>
  );
}

/* ================================================================== */
/* 7. Compare                                                          */
/* ================================================================== */

function comparePairs(catalog: CatalogModel[]) {
  const pairs: Array<[CatalogModel, CatalogModel]> = [];
  for (const [type, want] of [["CAR", 3], ["BIKE", 2], ["TRUCK", 1], ["AUTO", 1]] as const) {
    const byBody = new Map<string, CatalogModel[]>();
    for (const m of catalog) {
      if (m.type !== type || m.status !== "LAUNCHED" || m.variants.length === 0) continue;
      byBody.set(m.bodyType, [...(byBody.get(m.bodyType) ?? []), m]);
    }
    // Most popular rivals within the same body style.
    const candidates = [...byBody.values()]
      .flatMap((list) => {
        const out: Array<[CatalogModel, CatalogModel]> = [];
        for (let i = 0; i + 1 < list.length && out.length < 2; i += 2) out.push([list[i], list[i + 1]]);
        return out;
      })
      .sort((a, b) => b[0].popularity + b[1].popularity - (a[0].popularity + a[1].popularity));
    pairs.push(...candidates.slice(0, want));
  }
  return pairs.slice(0, 7);
}

export async function CompareSection({ locale }: { locale: Locale }) {
  const { catalog } = await getHomeContext();
  const pairs = comparePairs(catalog);
  return (
    <Panel labelledBy="compare-title" className="space-y-4">
      <SectionTitle id="compare-title">{t(locale, "compareTitle")}</SectionTitle>
      <Rail label="Popular comparisons">
        {pairs.map(([a, b]) => (
          <div key={`${a.id}-${b.id}`} className="snap-start shrink-0 w-[84vw] sm:w-[340px]">
            <TiltCard className="h-full rounded-[18px] border border-border bg-surface-2/60 overflow-hidden flex flex-col">
              <div className="relative grid grid-cols-2 gap-px bg-border">
                {[a, b].map((m) => (
                  <div key={m.id} className="card-media aspect-[4/3] overflow-hidden bg-surface-2">
                    <SmartImage src={m.image} alt={`${m.brand.name} ${m.name}`} width={340} height={255} sizes="170px" className="w-full h-full object-cover" />
                  </div>
                ))}
                <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-cta text-white text-xs font-extrabold inline-flex items-center justify-center ring-4 ring-surface">
                  VS
                </span>
              </div>
              <div className="p-4 grid grid-cols-2 gap-3 text-sm">
                {[a, b].map((m) => (
                  <div key={m.id}>
                    <div className="text-[11px] text-muted">{m.brand.name}</div>
                    <div className="font-display font-bold leading-tight">{m.name}</div>
                  </div>
                ))}
              </div>
              <div className="px-4 pb-4 mt-auto">
                <Link
                  href={`/compare/${a.brand.slug}-${a.slug}-vs-${b.brand.slug}-${b.slug}`}
                  className="flex h-10 items-center justify-center rounded-full border border-border text-sm font-semibold hover:border-accent hover:text-accent"
                >
                  {t(locale, "compareNow")}
                </Link>
              </div>
            </TiltCard>
          </div>
        ))}
        <div className="snap-start shrink-0 w-[70vw] sm:w-[240px]">
          <Link href="/compare" className="h-full min-h-[260px] rounded-[18px] border border-dashed border-border flex flex-col items-center justify-center gap-3 text-center p-6 hover:border-accent">
            <span className="h-14 w-14 rounded-full bg-accent-soft text-accent inline-flex items-center justify-center">
              <Scale className="w-6 h-6" aria-hidden="true" />
            </span>
            <span className="font-display font-bold">{t(locale, "compareVehiclesTitle")}</span>
            <span className="text-xs text-accent font-semibold">{t(locale, "startComparing")}</span>
          </Link>
        </div>
      </Rail>
    </Panel>
  );
}

/* ================================================================== */
/* 8. All brands                                                       */
/* ================================================================== */

export async function BrandsSection({ locale }: { locale: Locale }) {
  const brands = await getActiveBrands();
  const grid = (type: "CAR" | "BIKE" | "TRUCK" | "AUTO") => {
    const list = brands.filter((b) => b.type === type || b.type === "BOTH");
    const tile = (b: (typeof list)[number]) => {
      const href = getBrandUrl(type, b.slug);
      return (
      <li key={b.id}>
        <Link href={href} className="group flex flex-col items-center gap-2 text-center">
          {/* White tile keeps every uploaded logo legible in dark mode */}
          <span className="w-full aspect-[4/3] rounded-[18px] bg-white border border-border flex items-center justify-center p-3 sm:p-4 overflow-hidden transition group-hover:shadow-lg group-hover:-translate-y-0.5">
            <SmartImage logo src={b.logo} alt="" width={120} height={90} className="max-h-full max-w-full w-auto h-auto object-contain" />
          </span>
          <span className="text-xs sm:text-sm font-semibold group-hover:text-accent">{b.name}</span>
        </Link>
      </li>
      );
    };
    const first = list.slice(0, 12);
    const rest = list.slice(12);
    return (
      <div className="space-y-4">
        <ul className="grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4">{first.map(tile)}</ul>
        {rest.length > 0 && (
          <details className="group/more">
            <summary className="list-none cursor-pointer inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:border-accent hover:text-accent [&::-webkit-details-marker]:hidden">
              <span className="group-open/more:hidden">{t(locale, "viewMoreBrands")} ({rest.length})</span>
              <span className="hidden group-open/more:inline">{t(locale, "showFewerBrands")}</span>
            </summary>
            <ul className="mt-4 grid grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4">{rest.map(tile)}</ul>
          </details>
        )}
      </div>
    );
  };
  return (
    <Panel labelledBy="brands-title">
      <Tabs
        variant="segmented"
        label="Brand type"
        headerSlot={<SectionTitle id="brands-title">{t(locale, "allBrands")}</SectionTitle>}
        items={[
          { id: "CAR", label: t(locale, "cars"), content: grid("CAR") },
          { id: "BIKE", label: t(locale, "bikes"), content: grid("BIKE") },
          { id: "TRUCK", label: t(locale, "trucks"), content: grid("TRUCK") },
          { id: "AUTO", label: t(locale, "autoThreeWheel"), content: grid("AUTO") },
        ]}
      />
    </Panel>
  );
}

/* ================================================================== */
/* 9. On-road price banner                                             */
/* ================================================================== */

export async function OnRoadBanner({ locale }: { locale: Locale }) {
  const { city } = await getHomeContext();
  return (
    <section
      aria-labelledby="onroad-title"
      className="reveal cv-auto relative overflow-hidden rounded-[24px] p-6 sm:p-8 text-white"
      style={{ backgroundImage: "linear-gradient(100deg,#0B1B4D 0%,#1B3FC4 55%,#5A12D4 100%)" }}
    >
      <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-cyan/25 blur-3xl" aria-hidden="true" />
      <div className="relative grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
        <div className="space-y-1.5">
          <h2 id="onroad-title" className="font-display font-extrabold text-2xl sm:text-3xl">
            {t(locale, "onRoadBanner")}
          </h2>
          <p className="text-sm text-white/80">
            {t(locale, "onRoadBannerSub")} <strong className="text-white">{city.name}</strong>.
          </p>
        </div>
        <CityQuickPick />
      </div>
    </section>
  );
}

/* ================================================================== */
/* 10. Latest updates                                                  */
/* ================================================================== */

function UpdateCard({ a }: { a: ArticleListItem }) {
  const minutes = a.durationSec ? `${Math.floor(a.durationSec / 60)}:${String(a.durationSec % 60).padStart(2, "0")}` : null;
  return (
    <div className="snap-start shrink-0 w-[78vw] sm:w-[300px]">
      <TiltCard className="h-full rounded-[18px] border border-border bg-surface-2/60 overflow-hidden">
        <Link href={articleHref(a)} className="flex h-full flex-col">
          <div className="card-media relative aspect-[16/9] overflow-hidden">
            <SmartImage src={a.coverUrl} alt="" width={600} height={338} sizes="(min-width:640px) 300px, 78vw" className="w-full h-full object-cover" />
            {a.kind === "VIDEO" && (
              <>
                <span className="absolute inset-0 flex items-center justify-center bg-black/25" aria-hidden="true">
                  <PlayCircle className="w-12 h-12 text-white drop-shadow" />
                </span>
                {minutes && <span className="absolute bottom-2 right-2 rounded-md bg-black/75 px-1.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">{minutes}</span>}
              </>
            )}
          </div>
          <div className="p-4 space-y-2 flex-1 flex flex-col">
            <h3 className="font-display font-bold text-sm leading-snug line-clamp-2">{a.title}</h3>
            <p className="mt-auto text-[11px] text-muted flex flex-wrap gap-x-2">
              <span>{a.authorName}</span>
              <span aria-hidden="true">·</span>
              <time dateTime={new Date(a.publishAtMs).toISOString()}>{fmtDate(a.publishAtMs)}</time>
              {a.kind === "VIDEO" && a.viewCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{formatCount(a.viewCount)} views</span>
                </>
              )}
            </p>
          </div>
        </Link>
      </TiltCard>
    </div>
  );
}

export async function LatestUpdates({ locale }: { locale: Locale }) {
  const articles = await getLiveArticles();
  const tab = (kind: string, label: string) => {
    const list = articles.filter((a) => a.kind === kind).slice(0, 10);
    return {
      id: kind,
      label,
      content: list.length ? (
        <Rail label={label}>
          {list.map((a) => (
            <UpdateCard key={a.id} a={a} />
          ))}
        </Rail>
      ) : (
        <EmptyRail>{t(locale, "nothingHereYet")}</EmptyRail>
      ),
    };
  };
  return (
    <Panel labelledBy="updates-title">
      <Tabs
        variant="pill"
        label="Update type"
        headerSlot={
          <SectionTitle id="updates-title">{t(locale, "latestUpdates")}</SectionTitle>
        }
        items={[tab("NEWS", t(locale, "newsTab")), tab("EXPERT_REVIEW", t(locale, "expertReviewsTab")), tab("VIDEO", t(locale, "videosTab"))]}
      />
    </Panel>
  );
}

