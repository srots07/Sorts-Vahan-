import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { NEWS_FEEDS, type NewsFeed } from "./feeds";
import { parseFeed, type FeedItem } from "./parse-feed";
import { sourceCredit } from "./source-credit";

const MAX_AGE_MS = 7 * 24 * 3600 * 1000;
const MAX_PER_FEED = 5;
const MAX_FEED_BYTES = 3_000_000;
const DEFAULT_COVER = "/brand/article-default.svg";

export type FeedResult = { source: string; kind: NewsFeed["kind"]; created: number; error?: string };

async function fetchFeed(feed: NewsFeed): Promise<FeedItem[]> {
  const res = await fetch(feed.url, {
    cache: "no-store",
    signal: AbortSignal.timeout(12_000),
    headers: { Accept: "application/rss+xml, application/atom+xml, application/xml;q=0.9", "User-Agent": "Mozilla/5.0 (compatible; FeedReader/1.0)" },
  });
  if (!res.ok) throw new Error(`Feed answered HTTP ${res.status}`);
  const xml = await res.text();
  if (xml.length > MAX_FEED_BYTES) throw new Error("Feed is too large");
  return parseFeed(xml, feed.domain);
}

/** The stories of one feed worth importing: recent, not a YouTube Short, at most MAX_PER_FEED. */
export function pickRecent(items: FeedItem[], now = Date.now()): FeedItem[] {
  return items
    .filter((i) => {
      const age = now - i.publishedAt.getTime();
      return age <= MAX_AGE_MS && age >= 0 && !/#shorts?\b/i.test(i.title) && !i.url.includes("/shorts/");
    })
    .slice(0, MAX_PER_FEED);
}

/** Draft content: headline, short excerpt and a link to the publisher. Never the full article or its photos (copyright). */
export function toDraft(feed: NewsFeed, item: FeedItem) {
  // Some feeds start every description with the site name ("GaadiWaadi - …").
  const prefix = `${feed.source} - `;
  const excerpt = item.excerpt.startsWith(prefix) ? item.excerpt.slice(prefix.length) : item.excerpt;
  const videoId = feed.kind === "VIDEO" ? new URL(item.url).searchParams.get("v") : null;
  return {
    kind: feed.kind,
    title: item.title,
    slug: `${slugify(item.title).slice(0, 90).replace(/-+$/, "") || "story"}-${createHash("sha256").update(item.url).digest("hex").slice(0, 8)}`,
    summary: excerpt.length >= 10 ? excerpt : item.title,
    bodyMDX: sourceCredit(feed.kind, feed.source),
    coverUrl: videoId ? `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg` : DEFAULT_COVER,
    videoUrl: feed.kind === "VIDEO" ? item.url : null,
    status: "DRAFT" as const,
    publishAt: item.publishedAt,
    tags: [feed.kind, feed.source],
    readingMinutes: 1,
    sourceName: feed.source,
    sourceUrl: item.url,
  };
}

/** Saves one story as a draft. False when this link was imported before, even if its draft was since deleted. */
async function saveDraft(feed: NewsFeed, item: FeedItem, authorId: string): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.newsFeedItem.createMany({ data: [{ sourceUrl: item.url }], skipDuplicates: true });
    if (claimed.count === 0) return false;
    await tx.article.create({ data: { ...toDraft(feed, item), authorId } });
    return true;
  });
}

/** Scheduled runs have no signed-in user, so drafts belong to the longest-standing content-capable staff account. */
async function defaultAuthorId(): Promise<string> {
  for (const role of ["EDITOR", "ADMIN", "SUPER_ADMIN"] as const) {
    const user = await prisma.user.findFirst({ where: { role }, orderBy: { createdAt: "asc" }, select: { id: true } });
    if (user) return user.id;
  }
  throw new Error("News import needs a staff account to own the drafts");
}

/** Reads every feed and saves new stories as drafts. One broken feed never stops the others. */
export async function importNews(userId?: string): Promise<{ created: number; feeds: FeedResult[] }> {
  const authorId = userId ?? (await defaultAuthorId());
  const fetched = await Promise.allSettled(NEWS_FEEDS.map(fetchFeed));
  const feeds: FeedResult[] = [];
  // One feed at a time, in list order: see NEWS_FEEDS for why the order matters.
  for (const [i, feed] of NEWS_FEEDS.entries()) {
    const result: FeedResult = { source: feed.source, kind: feed.kind, created: 0 };
    feeds.push(result);
    const outcome = fetched[i];
    try {
      if (outcome.status === "rejected") throw outcome.reason;
      for (const item of pickRecent(outcome.value)) if (await saveDraft(feed, item, authorId)) result.created++;
    } catch (err) {
      console.error(`[news-import] ${feed.url}`, err);
      result.error = outcome.status === "rejected" ? "Feed could not be read" : "Stories could not be saved";
    }
  }
  const created = feeds.reduce((sum, f) => sum + f.created, 0);
  if (created > 0) {
    await prisma.auditLog.create({
      data: { userId: authorId, action: "IMPORT", entity: "Article", entityId: "news-feeds", diff: { created, scheduled: !userId } },
    });
  }
  return { created, feeds };
}
