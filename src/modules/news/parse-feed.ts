/** Small RSS 2.0 / Atom reader for the news import: only the fields a draft needs, always as plain text. */
export type FeedItem = { title: string; url: string; excerpt: string; publishedAt: Date };

const EXCERPT_MAX = 220;
const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”" };

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, e: string) => {
    if (e[0] !== "#") return NAMED[e.toLowerCase()] ?? whole;
    const code = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
  });
}

/** Raw inner text of the first <name> element, with CDATA unwrapped (or XML entities decoded). */
function element(xml: string, name: string): string {
  const inner = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i").exec(xml)?.[1]?.trim() ?? "";
  const cdata = /^<!\[CDATA\[([\s\S]*?)\]\]>$/.exec(inner);
  return cdata ? cdata[1] : decodeEntities(inner);
}

function toPlainText(html: string): string {
  return decodeEntities(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function toExcerpt(html: string): string {
  // WordPress feeds end with "The post … appeared first on …".
  const text = toPlainText(html).replace(/\s*The post .{0,400}? appeared first on .*$/, "").replace(/\s*(\[(…|\.\.\.)\]|Read more)\s*$/i, "…");
  if (text.length <= EXCERPT_MAX) return text;
  return `${text.slice(0, EXCERPT_MAX).replace(/\s+\S*$/, "")}…`;
}

/** Canonical https story link on the publisher's own domain, without tracking parameters; null otherwise. */
export function storyUrl(raw: string, domain: string): string | null {
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" || (u.hostname !== domain && !u.hostname.endsWith(`.${domain}`))) return null;
    for (const key of [...u.searchParams.keys()]) if (/^utm_/i.test(key)) u.searchParams.delete(key);
    u.hash = "";
    return u.toString();
  } catch {
    return null;
  }
}

/** Items of a feed, newest first. Items without a title, date or valid link are skipped. Throws when `xml` is not a feed. */
export function parseFeed(xml: string, domain: string): FeedItem[] {
  if (!/<(rss|feed)[\s>]/i.test(xml.slice(0, 2000))) throw new Error("Not an RSS or Atom feed");
  const items: FeedItem[] = [];
  for (const [, tag, body] of xml.matchAll(/<(item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi)) {
    const atom = tag.toLowerCase() === "entry";
    const link = atom
      ? decodeEntities(/<link\b(?=[^>]*\brel="alternate")[^>]*\bhref="([^"]+)"/i.exec(body)?.[1] ?? "")
      : element(body, "link");
    const url = storyUrl(link, domain);
    const title = toPlainText(element(body, "title")).slice(0, 200);
    const publishedAt = new Date(element(body, atom ? "published" : "pubDate"));
    if (!url || title.length < 5 || Number.isNaN(publishedAt.getTime())) continue;
    items.push({ title, url, excerpt: toExcerpt(element(body, atom ? "media:description" : "description")), publishedAt });
  }
  return items.sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime());
}
