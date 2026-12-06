import Link from "next/link";
import { getLiveArticles } from "@/lib/catalog";
import { getCitiesAndCurrent } from "@/lib/queries";
import { PlayCircle, Clock, Eye } from "lucide-react";
import { SmartImage } from "@/components/SmartImage";
import { PageAdBanner } from "@/components/PageAdBanner";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Automobile News Live — Launches, Reviews & Industry Updates",
  description: "Live automobile news, EV launches, commercial truck updates, 3-wheeler industry insights, and expert reviews.",
};

function articleHref(a: { kind: string; slug: string }) {
  return a.kind === "EXPERT_REVIEW"
    ? `/expert-reviews/${a.slug}`
    : a.kind === "VIDEO"
    ? `/videos/${a.slug}`
    : `/news/${a.slug}`;
}

function formatDate(ms: number) {
  return new Date(ms).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default async function NewsHubPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const { kind } = await searchParams;
  const activeKind = kind === "EXPERT_REVIEW" || kind === "VIDEO" || kind === "NEWS" ? kind : "ALL";

  const articles = (await getLiveArticles()).filter((a) => activeKind === "ALL" || a.kind === activeKind);
  const lead = articles[0];
  const headlines = articles.slice(1, 7);
  const rest = articles.slice(7);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
            Live Editorial Desk
          </span>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl mt-1">Automobile News Live</h1>
          <p className="text-sm text-muted mt-1">
            Launches, EV &amp; commercial fleet updates, expert road tests, and walkarounds.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-bold">
          {[
            { id: "ALL", label: "All", href: "/news" },
            { id: "NEWS", label: "News", href: "/news?kind=NEWS" },
            { id: "EXPERT_REVIEW", label: "Expert Reviews", href: "/news?kind=EXPERT_REVIEW" },
            { id: "VIDEO", label: "Videos", href: "/news?kind=VIDEO" },
          ].map((tab) => (
            <Link
              key={tab.id}
              href={tab.href}
              className={`rounded-full px-4 py-2 transition ${
                activeKind === tab.id ? "bg-cta text-white shadow" : "bg-surface border border-border hover:bg-surface-2"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      {articles.length === 0 ? (
        <div className="rounded-[18px] border border-border bg-surface p-12 text-center space-y-2">
          <p className="font-display font-bold text-lg">No stories published in this category yet</p>
          <p className="text-sm text-muted">Check back soon for the latest automobile news and reviews.</p>
        </div>
      ) : (
        <>
          {/* CarWale-inspired Top Newsroom Split: Lead Story (Left) + Headlines Feed (Right) */}
          {lead && (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-[20px] border border-border bg-surface p-5 sm:p-6 shadow-sm">
              <Link href={articleHref(lead)} className="lg:col-span-7 group space-y-3 block">
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span className="rounded-full bg-accent-soft text-accent px-2.5 py-0.5 font-bold uppercase text-[10px]">
                    {lead.kind.replace("_", " ")}
                  </span>
                  <span>{formatDate(lead.publishAtMs)}</span>
                </div>
                <h2 className="font-display font-extrabold text-2xl sm:text-3xl leading-snug group-hover:text-accent transition-colors">
                  {lead.title}
                </h2>
                <div className="relative aspect-[16/9] rounded-[14px] overflow-hidden bg-surface-2">
                  <SmartImage
                    priority
                    width={960}
                    height={540}
                    sizes="(min-width:1024px) 58vw, 100vw"
                    src={lead.coverUrl}
                    alt={lead.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  {lead.kind === "VIDEO" && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white">
                      <PlayCircle className="w-14 h-14" />
                    </span>
                  )}
                </div>
                <p className="text-sm text-muted leading-relaxed line-clamp-3">{lead.summary}</p>
                <div className="flex items-center gap-4 text-xs text-muted pt-1">
                  <span>By <strong className="text-foreground">{lead.authorName}</strong></span>
                  <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {lead.readingMinutes} min read</span>
                  {lead.viewCount > 0 && (
                    <span className="inline-flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {lead.viewCount.toLocaleString("en-IN")} views</span>
                  )}
                </div>
              </Link>

              <div className="lg:col-span-5 lg:border-l lg:border-border lg:pl-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted mb-2">Latest Headlines</h3>
                  <ul className="divide-y divide-border">
                    {headlines.map((h) => (
                      <li key={h.id}>
                        <Link href={articleHref(h)} className="block py-3 group">
                          <p className="text-sm font-semibold leading-snug text-foreground group-hover:text-accent transition-colors">
                            {h.title}
                          </p>
                          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">
                            <span className="uppercase font-bold text-coral">{h.kind.replace("_", " ")}</span>
                            <span>•</span>
                            <span>{formatDate(h.publishAtMs)}</span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}

          {/* Remaining Articles Grid */}
          {rest.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {rest.map((a) => (
                <Link
                  key={a.id}
                  href={articleHref(a)}
                  className="rounded-[16px] border border-border bg-surface overflow-hidden hover:shadow-lg transition flex flex-col group"
                >
                  <div className="relative aspect-[16/9] bg-surface-2">
                    <SmartImage width={640} height={360} sizes="(min-width:768px) 33vw, 100vw" src={a.coverUrl} alt={a.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    {a.kind === "VIDEO" && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white">
                        <PlayCircle className="w-12 h-12" />
                      </span>
                    )}
                  </div>
                  <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-coral">{a.kind.replace("_", " ")}</span>
                      <h2 className="font-display font-bold text-base mt-1 line-clamp-2 group-hover:text-accent">{a.title}</h2>
                      <p className="text-xs text-muted mt-1 line-clamp-2">{a.summary}</p>
                    </div>
                    <div className="text-[11px] text-muted pt-2 border-t border-border/50 flex justify-between">
                      <span>{a.authorName}</span>
                      <span>{formatDate(a.publishAtMs)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
