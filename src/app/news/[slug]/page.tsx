import { notFound } from "next/navigation";
import Link from "next/link";
import { getArticleBySlug } from "@/lib/catalog";
import { getCitiesAndCurrent, getTargetedAd } from "@/lib/queries";
import { AdSlot } from "@/components/AdSlot";
import { SmartImage } from "@/components/SmartImage";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);
  return {
    title: article?.title || "Article",
    description: article?.summary || "",
  };
}

export default async function ArticleDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [{ currentCity }, article] = await Promise.all([
    getCitiesAndCurrent(),
    getArticleBySlug(slug),
  ]);
  if (!article) notFound();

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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="text-xs text-muted">
        <Link href="/news" className="hover:text-cobalt">News &amp; Reviews</Link> / {article.kind.replace("_", " ")}
      </div>
      <h1 className="font-display font-extrabold text-3xl sm:text-4xl leading-tight">{article.title}</h1>
      <div className="text-xs text-muted flex gap-4">
        <span>By <strong className="text-foreground">{article.author.name}</strong></span>
        <span>{new Date(article.publishAt).toDateString()}</span>
        <span>{article.readingMinutes} min read</span>
      </div>

      {article.videoUrl ? (
        <div className="aspect-video rounded-[14px] overflow-hidden border border-border bg-black">
          <iframe src={article.videoUrl} title={article.title} className="w-full h-full" allowFullScreen />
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

