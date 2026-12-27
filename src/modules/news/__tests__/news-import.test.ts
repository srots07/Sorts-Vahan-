import { describe, expect, it, vi } from "vitest";
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
import { videoEmbed } from "@/lib/validation";
import type { NewsFeed } from "../feeds";
import { pickRecent, toDraft } from "../import-news";
import { parseFeed, storyUrl } from "../parse-feed";
import { isExcerptOnly } from "../source-credit";
import { vehicleName } from "@/lib/utils";

const rss = (items: string) => `<?xml version="1.0"?><rss version="2.0"><channel><title>Site</title>${items}</channel></rss>`;
const item = (o: { title?: string; link?: string; desc?: string } = {}) =>
  `<item><title>${o.title ?? "New SUV launched &#8211; price &amp; specs"}</title><link>${o.link ?? "https://www.example.com/a?utm_source=rss"}</link>
   <pubDate>Sat, 26 Dec 2026 12:00:00 +0000</pubDate><description><![CDATA[${o.desc ?? '<img src="x.jpg"/><p>It&#8217;s here.</p><p>The post <a href="#">New SUV</a> appeared first on <a>Site</a>.</p>'}]]></description></item>`;
const feed: NewsFeed = { source: "Example", kind: "NEWS", url: "https://www.example.com/feed", domain: "example.com" };

describe("parseFeed", () => {
  it("reads RSS items as plain text", () => {
    expect(parseFeed(rss(item()), "example.com")).toEqual([
      { title: "New SUV launched – price & specs", url: "https://www.example.com/a", excerpt: "It’s here.", publishedAt: new Date("2026-12-26T12:00:00Z") },
    ]);
  });

  it("reads YouTube Atom entries", () => {
    const xml = `<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Drive review</title><link rel="alternate" href="https://www.youtube.com/watch?v=tPls7pBQ-IE"/>
      <published>2026-12-26T05:30:06+00:00</published><media:group><media:description>About the car</media:description></media:group></entry></feed>`;
    const [i] = parseFeed(xml, "youtube.com");
    expect(i).toMatchObject({ title: "Drive review", url: "https://www.youtube.com/watch?v=tPls7pBQ-IE", excerpt: "About the car" });
    const draft = toDraft({ ...feed, kind: "VIDEO" }, i);
    expect(draft.coverUrl).toBe("https://i.ytimg.com/vi/tPls7pBQ-IE/hqdefault.jpg");
    expect(videoEmbed(draft.videoUrl)?.kind).toBe("iframe");
  });

  it("caps the excerpt", () => {
    const [i] = parseFeed(rss(item({ desc: "word ".repeat(500) })), "example.com");
    expect(i.excerpt.length).toBeLessThanOrEqual(221);
    expect(i.excerpt.endsWith("word…")).toBe(true);
  });

  it("skips links that are not https on the publisher's domain", () => {
    expect(parseFeed(rss(item({ link: "javascript:alert(1)" }) + item({ link: "https://evil.test/a" })), "example.com")).toEqual([]);
    expect(storyUrl("https://notexample.com/a", "example.com")).toBeNull();
  });

  it("rejects a page that is not a feed", () => {
    expect(() => parseFeed("<!DOCTYPE html><html></html>", "example.com")).toThrow(/Not an RSS/);
  });
});

describe("drafts", () => {
  const story = { title: "New SUV launched", url: "https://www.example.com/a", excerpt: "", publishedAt: new Date("2026-12-26T12:00:00Z") };
  const now = Date.parse("2026-12-27T12:00:00Z");

  it("are never published, credit the source and use our own cover", () => {
    expect(toDraft(feed, story)).toMatchObject({ status: "DRAFT", sourceName: "Example", sourceUrl: story.url, summary: story.title, coverUrl: "/brand/article-default.svg", videoUrl: null });
  });

  it("drop the site name some feeds put before the excerpt", () => {
    expect(toDraft(feed, { ...story, excerpt: "Example - A new SUV is here." }).summary).toBe("A new SUV is here.");
  });

  it("have a stable slug that differs per link", () => {
    expect(toDraft(feed, story).slug).toBe(toDraft(feed, story).slug);
    expect(toDraft(feed, { ...story, url: `${story.url}2` }).slug).not.toBe(toDraft(feed, story).slug);
  });

  it("come from at most 5 recent stories, without Shorts", () => {
    const old = { ...story, publishedAt: new Date("2026-12-01T00:00:00Z") };
    const short = { ...story, title: "Mini Defender! #shorts" };
    expect(pickRecent([old, short, ...Array(8).fill(story)], now)).toHaveLength(5);
    expect(pickRecent([old, short], now)).toEqual([]);
  });
});

describe("search visibility", () => {
  const story = { title: "New SUV launched", url: "https://www.example.com/a", excerpt: "", publishedAt: new Date("2026-12-26T12:00:00Z") };

  it("hides an imported story until an editor writes our own text", () => {
    const draft = toDraft(feed, story);
    expect(isExcerptOnly(draft)).toBe(true);
    expect(isExcerptOnly({ ...draft, bodyMDX: `${draft.bodyMDX} We drove it for a week.` })).toBe(false);
    expect(isExcerptOnly({ ...draft, sourceName: null })).toBe(false);
  });

  it("does not repeat a word shared by brand and model", () => {
    expect(vehicleName("Piaggio Ape", "Ape Xtra LDX")).toBe("Piaggio Ape Xtra LDX");
    expect(vehicleName("Tata", "Nexon")).toBe("Tata Nexon");
  });
});
