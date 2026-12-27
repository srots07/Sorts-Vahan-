import type { ArticleKind } from "@prisma/client";

export type NewsFeed = {
  /** Shown to readers as the source of the story. */
  source: string;
  kind: ArticleKind;
  url: string;
  /** Story links must be on this domain (or a subdomain); anything else in the feed is skipped. */
  domain: string;
};

const youtube = (source: string, channelId: string): NewsFeed => ({
  source,
  kind: "VIDEO",
  url: `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`,
  domain: "youtube.com",
});

/**
 * Public RSS/Atom feeds the news import reads. Add or remove a line to change the sources.
 * Review feeds come first: a publisher's main feed repeats its reviews, and the first feed to list a link sets its kind.
 */
export const NEWS_FEEDS: NewsFeed[] = [
  { source: "RushLane", kind: "EXPERT_REVIEW", url: "https://www.rushlane.com/category/reviews/feed", domain: "rushlane.com" },
  { source: "GaadiWaadi", kind: "EXPERT_REVIEW", url: "https://gaadiwaadi.com/reviews/feed/", domain: "gaadiwaadi.com" },
  { source: "RushLane", kind: "NEWS", url: "https://www.rushlane.com/feed", domain: "rushlane.com" },
  { source: "GaadiWaadi", kind: "NEWS", url: "https://gaadiwaadi.com/feed/", domain: "gaadiwaadi.com" },
  { source: "MotorBeam", kind: "NEWS", url: "https://www.motorbeam.com/feed/", domain: "motorbeam.com" },
  youtube("Autocar India", "UCjWs7BxyjO5SLqevxSmp4vQ"),
  youtube("PowerDrift", "UCMDV6J2hWXet7ZCfgrXGgeg"),
  youtube("MotorBeam", "UC-sc9TAs4scvSUMpixFhcLA"),
];
