import { notFound } from "next/navigation";
import Link from "next/link";
import { getLiveArticleBySlug } from "@/lib/catalog";
import { getCitiesAndCurrent, getTargetedAd } from "@/lib/queries";
import { AdSlot } from "@/components/AdSlot";
import { SmartImage } from "@/components/SmartImage";
import { jsonLdString } from "@/lib/utils";
import { videoEmbed } from "@/lib/validation";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getLiveArticleBySlug(slug);
  return {
    title: article?.title || "Article",
    description: article?.summary || "",
  };
}

export default async function ArticleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ currentCity }, article] = await Promise.all([
    getCitiesAndCurrent(),
    getLiveArticleBySlug(slug),
  ]);
  if (!article) notFound();
  // Only real video files or YouTube/Vimeo embeds; anything else falls back to the cover image.
  const video = videoEmbed(article.videoUrl);

  const inlineAd = await getTargetedAd("NEWS_INLINE", { citySlug: currentCity.slug });
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    datePublished: article.publishAt,
    author: { "@type": "Person", name: article.author.name },
    image: [article.coverUrl],
  };

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />
      <div className="text-xs text-muted">
        <Link href="/news" className="hover:text-cobalt">News &amp; Reviews</Link> / {article.kind.replace("_", " ")}
      </div>
      <h1 className="font-display font-extrabold text-3xl sm:text-4xl leading-tight">{article.title}</h1>
      <div className="text-xs text-muted flex gap-4">
        <span>By <strong className="text-foreground">{article.author.name}</strong></span>
        <span>{new Date(article.publishAt).toDateString()}</span>
        <span>{article.readingMinutes} min read</span>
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
        <SmartImage priority width={1200} height={675} sizes="(min-width:896px) 896px, 100vw" src={article.coverUrl} alt={article.title} className="w-full aspect-[16/9] object-cover rounded-[14px]" />
      )}

      <p className="text-base font-medium text-foreground leading-relaxed">{article.summary}</p>
      <div className="prose dark:prose-invert max-w-none text-sm leading-7 text-muted whitespace-pre-line">
        {article.bodyMDX}
      </div>

      {inlineAd && <AdSlot ad={inlineAd} page={`/news/${slug}`} citySlug={currentCity.slug} />}
    </article>
  );
}

