import { absoluteUrl, pageMeta, SITE_NAME } from "@/lib/seo";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Clock, Eye } from "lucide-react";
import { getLiveArticleBySlug, getLiveArticles } from "@/lib/catalog";
import { SmartImage } from "@/components/SmartImage";
import { jsonLdString } from "@/lib/utils";
import { safeHref, videoEmbed } from "@/lib/validation";
import { isExcerptOnly } from "@/modules/news/source-credit";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getLiveArticleBySlug(slug);
  if (!article) return {};
  return pageMeta({
    title: article.title,
    description: article.summary,
    path: `/news/${slug}`,
    image: article.coverUrl,
    type: "article",
    noindex: isExcerptOnly(article),
  });
}

/** Simple safe renderer for editorial markdown blocks (## headings, - bullets, paragraphs). */
function ArticleBody({ body }: { body: string }) {
  const blocks = body.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="space-y-5 text-[15px] leading-7 text-foreground/90">
      {blocks.map((block, idx) => {
        if (block.startsWith("## ")) {
          const lines = block.split("\n");
          const heading = lines[0].replace(/^##\s+/, "");
          const rest = lines.slice(1).join("\n").trim();
          return (
            <div key={idx} className="space-y-2.5 pt-2">
              <h2 className="font-display font-bold text-xl sm:text-2xl text-foreground">{heading}</h2>
              {rest && <ArticleBody body={rest} />}
            </div>
          );
        }
        const lines = block.split("\n").map((l) => l.trim());
        if (lines.every((l) => l.startsWith("- "))) {
          return (
            <ul key={idx} className="rounded-[14px] bg-surface-2 border border-border p-4 space-y-2 list-disc pl-8 text-sm font-medium text-foreground">
              {lines.map((l, j) => (
                <li key={j}>{l.replace(/^-+\s+/, "")}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="text-muted leading-relaxed">
            {block}
          </p>
        );
      })}
    </div>
  );
}

export default async function ArticleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [article, allArticles] = await Promise.all([
    getLiveArticleBySlug(slug),
    getLiveArticles(),
  ]);
  if (!article) notFound();

  const video = videoEmbed(article.videoUrl);
  // Imported stories are credited to their publisher, not to the staff account that owns the draft.
  const byline = article.sourceName ?? article.author.name;
  const sourceHref = safeHref(article.sourceUrl);
  const latestSidebar = allArticles.filter((a) => a.slug !== slug).slice(0, 6);

  const videoLd = video && {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: article.title,
    description: article.summary,
    thumbnailUrl: [absoluteUrl(article.coverUrl)],
    uploadDate: article.publishAt,
    ...(video.kind === "iframe" ? { embedUrl: video.src } : { contentUrl: absoluteUrl(video.src) }),
  };
  const articleLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    datePublished: article.publishAt,
    author: { "@type": article.sourceName ? "Organization" : "Person", name: byline },
    ...(sourceHref ? { isBasedOn: sourceHref } : {}),
    publisher: { "@type": "Organization", name: SITE_NAME, logo: { "@type": "ImageObject", url: absoluteUrl("/brand/logo.png") } },
    mainEntityOfPage: absoluteUrl(`/news/${slug}`),
    image: [absoluteUrl(article.coverUrl)],
  };
  const jsonLd = article.kind === "VIDEO" && videoLd ? videoLd : articleLd;

  return (
    <article className="mx-auto max-w-7xl px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8 items-start">
        <div className="space-y-6 min-w-0">
          <div className="text-xs text-muted flex items-center gap-2">
            <Link href="/news" className="hover:text-accent font-semibold">Automobile News Live</Link>
            <span>/</span>
            <span className="uppercase font-bold text-coral">{article.kind.replace("_", " ")}</span>
          </div>

          <h1 className="font-display font-extrabold text-2xl sm:text-4xl leading-tight">{article.title}</h1>

          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-border py-3 text-xs text-muted">
            <div className="flex items-center gap-3">
              <span className="h-9 w-9 rounded-full bg-cta text-white inline-flex items-center justify-center font-bold text-sm shrink-0">
                {byline.slice(0, 1).toUpperCase()}
              </span>
              <div>
                <div className="font-bold text-foreground">{byline}</div>
                <div>{new Date(article.publishAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {article.readingMinutes} min read</span>
              {article.viewCount > 0 && (
                <span className="inline-flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> {article.viewCount.toLocaleString("en-IN")} Views</span>
              )}
            </div>
          </div>

          {video ? (
            <div className="aspect-video rounded-[14px] overflow-hidden border border-border bg-black">
              {video.kind === "file" ? (
                <video src={video.src} controls preload="metadata" poster={article.coverUrl} className="w-full h-full" />
              ) : (
                <iframe
                  src={video.src}
                  title={article.title}
                  className="w-full h-full"
                  allow="encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                  sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
                />
              )}
            </div>
          ) : (
            <div className="rounded-[14px] overflow-hidden border border-border bg-surface-2">
              <SmartImage
                priority
                width={1200}
                height={675}
                sizes="(min-width:1024px) 840px, 100vw"
                src={article.coverUrl}
                alt={article.title}
                className="w-full aspect-[16/9] object-cover"
              />
            </div>
          )}

          <p className="text-base sm:text-lg font-medium text-foreground leading-relaxed">{article.summary}</p>

          <ArticleBody body={article.bodyMDX} />

          {sourceHref && (
            <a href={sourceHref} target="_blank" rel="noopener noreferrer" className="inline-block text-sm font-bold text-accent hover:underline">
              {article.kind === "VIDEO" ? "Watch on YouTube" : `Read the full story on ${byline}`}
            </a>
          )}

        </div>

        {/* Right Sticky Newsroom Sidebar */}
        <aside className="space-y-6 lg:sticky lg:top-24">
          <div className="rounded-[14px] border border-border bg-surface p-5 space-y-3">
            <h2 className="font-display font-bold text-base">Latest Automobile News</h2>
            <ul className="divide-y divide-border">
              {latestSidebar.map((item) => {
                const href = `/news/${item.slug}`;
                return (
                  <li key={item.id}>
                    <Link href={href} className="block py-3 group">
                      <p className="text-xs font-semibold leading-snug text-foreground group-hover:text-accent transition-colors">
                        {item.title}
                      </p>
                      <span className="text-xs text-muted mt-1 block">
                        {new Date(item.publishAtMs).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="rounded-[14px] border border-border bg-surface p-5 space-y-3">
            <h2 className="font-display font-bold text-base">Explore Vehicles</h2>
            <div className="grid grid-cols-2 gap-2 text-xs font-semibold">
              <Link href="/new-cars" className="rounded-lg bg-surface-2 border border-border px-3 py-2 hover:border-accent">New Cars</Link>
              <Link href="/new-bikes" className="rounded-lg bg-surface-2 border border-border px-3 py-2 hover:border-accent">New Bikes</Link>
              <Link href="/new-trucks" className="rounded-lg bg-surface-2 border border-border px-3 py-2 hover:border-accent">Trucks</Link>
              <Link href="/new-autos" className="rounded-lg bg-surface-2 border border-border px-3 py-2 hover:border-accent">Auto (3-Wheel)</Link>
              <Link href="/new-buses" className="rounded-lg bg-surface-2 border border-border px-3 py-2 hover:border-accent">Buses</Link>
            </div>
          </div>
        </aside>
      </div>
    </article>
  );
}
