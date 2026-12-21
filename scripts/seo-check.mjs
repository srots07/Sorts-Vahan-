// Checks every sitemap URL in one run: loads, is indexable, has title, description, a matching canonical,
// one <h1> and readable structured data. Then follows internal links and social images to find broken ones.
// Usage: npm run seo:check -- https://your-domain.com     (default http://localhost:3000)
const base = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
const get = (url) => fetch(url, { redirect: "manual", headers: { "User-Agent": "Googlebot (seo-check)" } });
const decode = (s) => s.replace(/&amp;/g, "&").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');
const attr = (html, tag, key, value, want) => {
  const found = html.match(new RegExp(`<${tag}[^>]*\\s${key}="${value}"[^>]*>`, "i"))?.[0];
  return found && decode(found.match(new RegExp(`\\s${want}="([^"]*)"`, "i"))?.[1] ?? "");
};

const sitemapRes = await get(`${base}/sitemap.xml`);
if (!sitemapRes.ok) throw new Error(`${base}/sitemap.xml returned ${sitemapRes.status}`);
const urls = [...(await sitemapRes.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => decode(m[1]));
console.log(`Checking ${urls.length} URLs from ${base}/sitemap.xml`);

const problems = [];
const titles = new Map();
const links = new Map(); // internal link or image -> first page that uses it
const origin = urls.length ? new URL(urls[0]).origin : base;
if (origin !== base) problems.push(`sitemap lists ${origin}, not ${base}: set NEXT_PUBLIC_SITE_URL and rebuild`);

async function check(url) {
  const path = new URL(url).pathname;
  const res = await get(base + path);
  if (res.status !== 200) return problems.push(`${path}: HTTP ${res.status}`);
  const html = await res.text();
  const robots = `${res.headers.get("x-robots-tag") ?? ""} ${attr(html, "meta", "name", "robots", "content") ?? ""}`;
  if (/noindex/i.test(robots)) problems.push(`${path}: noindex`);
  const title = decode(html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? "");
  if (!title) problems.push(`${path}: no <title>`);
  else titles.set(title, [...(titles.get(title) ?? []), path]);
  if (!attr(html, "meta", "name", "description", "content")) problems.push(`${path}: no description`);
  const canonical = attr(html, "link", "rel", "canonical", "href");
  if (!canonical) problems.push(`${path}: no canonical`);
  else if (canonical.replace(/\/$/, "") !== url.replace(/\/$/, "")) problems.push(`${path}: canonical is ${canonical}`);

  const markup = html.replace(/<script\b[\s\S]*?<\/script>/gi, "");
  const headings = markup.match(/<h1[\s>]/gi)?.length ?? 0;
  if (headings !== 1) problems.push(`${path}: ${headings} <h1> headings`);
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(json);
    } catch {
      problems.push(`${path}: structured data is not valid JSON`);
    }
  }
  const found = [...markup.matchAll(/<a\s[^>]*?href="(\/(?!\/)[^"#]*)/g)].map((m) => decode(m[1]));
  const image = attr(html, "meta", "property", "og:image", "content");
  if (image?.startsWith(origin)) found.push(image.slice(origin.length));
  for (const link of found) if (!links.has(link)) links.set(link, path);
}

async function pool(items, worker) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let item; (item = queue.shift()); ) await worker(item).catch((e) => problems.push(`${item}: ${e.message}`));
    }),
  );
}

await pool(urls, check);

// Links to pages already checked are covered; private areas redirect to sign-in by design.
const listed = new Set(urls.map((u) => new URL(u).pathname));
// Listings produce thousands of near-identical links, so each kind (same first segment) is sampled.
const kinds = {};
const others = [...links.keys()].filter((l) => {
  if (listed.has(l) || /^\/(admin|account|api)\b/.test(l)) return false;
  const kind = l.split(/[/?]/)[1];
  return (kinds[kind] = (kinds[kind] ?? 0) + 1) <= 5;
});
console.log(`Following ${others.length} other internal links`);
await pool(others, async (link) => {
  const res = await get(base + link);
  await res.arrayBuffer();
  if (res.status >= 400) problems.push(`broken link ${link} (HTTP ${res.status}), used on ${links.get(link)}`);
});
for (const [title, paths] of titles) if (paths.length > 1) problems.push(`same title "${title}": ${paths.join(", ")}`);

console.log(problems.length ? `${problems.length} problem(s):\n${problems.join("\n")}` : "All pages are ready to be indexed.");
process.exitCode = problems.length ? 1 : 0;
