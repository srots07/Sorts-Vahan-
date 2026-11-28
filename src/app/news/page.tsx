import Link from "next/link";
import { getLiveArticles } from "@/lib/catalog";
import { PlayCircle } from "lucide-react";
import { SmartImage } from "@/components/SmartImage";

export const revalidate = 60;

export default async function NewsHubPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const { kind } = await searchParams;
  const activeKind = kind === "EXPERT_REVIEW" || kind === "VIDEO" || kind === "NEWS" ? kind : "ALL";

  const articles = (await getLiveArticles()).filter((a) => activeKind === "ALL" || a.kind === activeKind);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
        <div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl">Auto News, Expert Reviews &amp; Videos</h1>
          <p className="text-sm text-muted mt-1">Road tests, launches, and walkarounds from the Sorts Vahan editorial desk.</p>
        </div>

        <div className="flex gap-2 text-xs font-bold">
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
                activeKind === tab.id ? "bg-cobalt text-white" : "bg-surface border border-border hover:bg-surface-2"
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {articles.map((a) => {
          const href =
            a.kind === "EXPERT_REVIEW"
              ? `/expert-reviews/${a.slug}`
              : a.kind === "VIDEO"
              ? `/videos/${a.slug}`
              : `/news/${a.slug}`;
          return (
            <Link
              key={a.id}
              href={href}
              className="rounded-[14px] border border-border bg-surface overflow-hidden hover:shadow-lg transition flex flex-col"
            >
              <div className="relative aspect-[16/9] bg-surface-2">
                <SmartImage width={640} height={360} sizes="(min-width:768px) 33vw, 100vw" src={a.coverUrl} alt={a.title} className="w-full h-full object-cover" />
                {a.kind === "VIDEO" && (
                  <span className="absolute inset-0 flex items-center justify-center bg-black/35 text-white">
                    <PlayCircle className="w-12 h-12" />
                  </span>
                )}
              </div>
              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase text-coral">{a.kind.replace("_", " ")}</span>
                  <h2 className="font-display font-bold text-base mt-1 line-clamp-2">{a.title}</h2>
                  <p className="text-xs text-muted mt-1 line-clamp-2">{a.summary}</p>
                </div>
                <div className="text-[11px] text-muted pt-2 border-t border-border/50 flex justify-between">
                  <span>{a.authorName}</span>
                  <span>{a.readingMinutes} min read</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

