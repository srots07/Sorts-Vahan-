// E2E: image-only hero + model gallery (no 3D), driven through the real UI in local Chrome (DevTools protocol, no deps).
//
//   node --env-file=.env scripts/e2e/media.e2e.mjs [baseUrl]   (default http://localhost:3000)
//   CHROME_PATH="…/chrome.exe" to override the browser.
//   E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD (default: the seeded super admin).
//
// Creates a temporary car (via the admin catalog API, with colour-tagged photos) and a temporary hero slide,
// and hard-deletes both at the end (DATABASE_URL needed for the cleanup).
//
// Checks:
//  1. Home hero: an admin-created slide (headline + CTA) shows above the search card; it is deleted afterwards.
//  2. Model page: category pills, thumbnails, colour swatch, fullscreen lightbox (zoom, Esc).
//  3. No WebGL: no <canvas>, no .glb/.gltf/draco/basis/.hdr requests.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const BASE = process.argv[2] || "http://localhost:3000";
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const ADMIN = { email: process.env.E2E_ADMIN_EMAIL || "admin@gaadihub.in", password: process.env.E2E_ADMIN_PASSWORD || "Admin@123" };
const IMG = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=70`;
const PORT = 9400 + Math.floor(Math.random() * 400);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(path.join(tmpdir(), "sv-e2e-"));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--headless=new", "--no-first-run", "--window-size=1280,900", "about:blank"], { stdio: "ignore" });

let ws;
let seq = 0;
const pending = new Map();
const requested = [];
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};

async function connect() {
  for (let i = 0; i < 60; i++) {
    await sleep(200);
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((r) => ws.addEventListener("open", r));
        ws.addEventListener("message", (e) => {
          const m = JSON.parse(e.data);
          if (m.method === "Network.requestWillBeSent") requested.push(m.params.request.url);
          if (m.id && pending.has(m.id)) {
            pending.get(m.id)(m);
            pending.delete(m.id);
          }
        });
        return;
      }
    } catch {}
  }
  throw new Error("Chrome did not start");
}
const send = (method, params = {}) =>
  new Promise((res) => {
    const id = ++seq;
    pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
const js = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
async function waitFor(expr, timeout = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await js(`(() => { try { return !!(${expr}) } catch { return false } })()`)) return true;
    await sleep(250);
  }
  return false;
}
const goto = async (p) => {
  await send("Page.navigate", { url: BASE + p });
  await waitFor(`document.readyState === "complete"`);
  await sleep(1200);
};
const click = (selectorExpr) => js(`(() => { const el = ${selectorExpr}; if (!el) return false; el.scrollIntoView({block:"center"}); el.click(); return true; })()`);
const api = (method, url, body) =>
  js(`fetch(${JSON.stringify(url)}, { method: ${JSON.stringify(method)}, headers: { "Content-Type": "application/json" }, body: ${body ? JSON.stringify(JSON.stringify(body)) : "undefined"} }).then(async r => ({ status: r.status, body: await r.json().catch(() => null) }))`);
async function brandId() {
  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  const b = await prisma.brand.findFirst({ where: { type: { in: ["CAR", "BOTH"] } }, orderBy: { name: "asc" }, select: { id: true } });
  await prisma.$disconnect();
  return b?.id;
}
const no3dRequests = () => requested.filter((u) => /\.(glb|gltf|hdr|usdz)(\?|$)|draco|basis_transcoder/i.test(u));

let slideId = null;
let modelId = null;
try {
  await connect();
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Network.enable");

  // 1. Home hero managed in admin
  await goto("/");
  const login = await api("POST", "/api/auth/login", ADMIN);
  check("admin login", login?.status === 200, `HTTP ${login?.status}`);
  const headline = `E2E hero ${Date.now()}`;
  const created = await api("POST", "/api/admin/hero-slides", {
    imageDesktop: "/brand/hero-banner.jpg",
    alt: "E2E hero banner",
    headline,
    ctaLabel: "See offers",
    link: "/offers",
    order: 0,
  });
  slideId = created?.body?.slide?.id ?? null;
  check("admin creates a hero slide", created?.status === 201 && slideId, `HTTP ${created?.status}`);
  const invalid = await api("POST", "/api/admin/hero-slides", { imageDesktop: "javascript:alert(1)", alt: "x" });
  check("invalid hero slide rejected", invalid?.status === 400, invalid?.body?.error);

  await goto("/");
  check("home hero shows the slide headline", await waitFor(`document.body.innerText.includes(${JSON.stringify(headline)})`, 10000));
  check("hero CTA links to /offers", await js(`[...document.querySelectorAll('a[href="/offers"]')].some(a => a.textContent.includes("See offers"))`));
  check("hero image is eager + high priority (LCP)", await js(`(() => { const i = document.querySelector('picture img'); return i && i.loading === "eager" && i.fetchPriority === "high"; })()`));
  check("search card overlaps the hero (Cars | Bikes, New | Used)", await js(`!!document.querySelector('#find-ride') && document.body.innerText.includes("Bikes") && document.body.innerText.includes("Used")`));
  check("home has no <canvas>", await js(`document.querySelectorAll("canvas").length === 0`));

  // 2. Model gallery — temporary car with general + colour-tagged photos
  const slug = `e2e-gallery-${Date.now()}`;
  const saved = await api("POST", "/api/admin/catalog", {
    type: "CAR",
    brandId: process.env.E2E_BRAND_ID || (await brandId()),
    name: "E2E Gallery",
    slug,
    bodyType: "SUV",
    segment: "Compact SUV",
    status: "LAUNCHED",
    summary: "Temporary e2e model for the photo gallery test.",
    powertrains: [{ fuel: "PETROL", engineName: "1.2L Petrol", transmissions: [{ type: "MANUAL", gears: 5 }] }],
    variants: [{ name: "Base", fuel: "Petrol", transmission: "Manual", exShowroomPrice: 800000, isBase: true }],
    colours: [
      { name: "E2E Red", hex: "#C0392B", priceDelta: 0 },
      { name: "E2E Blue", hex: "#1B3FC4", priceDelta: 5000 },
    ],
    media: [
      { kind: "EXTERIOR", url: IMG("photo-1583121274602-3e2820c69888"), alt: "Front", order: 1 },
      { kind: "INTERIOR", url: IMG("photo-1503376780353-7e6692767b70"), alt: "Cabin", order: 2 },
      { kind: "DASHBOARD", url: IMG("photo-1494976388531-d1058494cdd8"), alt: "Dashboard", order: 3 },
      { kind: "EXTERIOR", url: IMG("photo-1549317661-bd82d83b72df"), alt: "Red front", order: 4, colourName: "E2E Red" },
      { kind: "EXTERIOR", url: IMG("photo-1552519507-da3b142c6e3d"), alt: "Red side", order: 5, colourName: "E2E Red" },
    ],
  });
  modelId = saved?.body?.model?.id ?? null;
  check("admin saves a car with colour-tagged photos", saved?.status === 200 && modelId, saved?.body?.error ?? `HTTP ${saved?.status}`);
  const detail = await api("GET", `/api/admin/catalog?id=${encodeURIComponent(modelId ?? "")}`);
  const brandSlug = detail?.body?.model?.brand?.slug;
  const redId = detail?.body?.model?.colours?.find((c) => c.name === "E2E Red")?.id;
  check("photos linked to the colour by name", detail?.body?.model?.media?.filter((m) => m.colourId && m.colourId === redId).length === 2);

  await goto(`/${brandSlug}-cars/${slug}`);
  check("model page renders", await js(`document.body.innerText.includes("E2E Gallery")`));
  check("model page has no <canvas>", await js(`document.querySelectorAll("canvas").length === 0`));
  const pills = await js(`[...document.querySelectorAll('[role=tablist][aria-label="Image categories"] [role=tab]')].map(b => b.textContent.trim())`);
  check("category pills start with Overview", pills?.[0] === "Overview", (pills || []).join(", "));
  const thumbs = await js(`document.querySelectorAll('[aria-label="Thumbnails"] button').length`);
  check("thumbnail strip shows the 3 general photos", thumbs === 3, `${thumbs} thumbnails`);
  if (thumbs > 1) {
    await click(`document.querySelectorAll('[aria-label="Thumbnails"] button')[1]`);
    check("thumbnail selects photo 2", await waitFor(`document.querySelectorAll('[aria-label="Thumbnails"] button')[1].getAttribute("aria-current") === "true"`, 3000));
  }
  if ((pills || []).length > 1) {
    const second = pills[1];
    await click(`[...document.querySelectorAll('[role=tablist][aria-label="Image categories"] [role=tab]')][1]`);
    check(`"${second}" pill selects`, await waitFor(`[...document.querySelectorAll('[role=tablist][aria-label="Image categories"] [role=tab]')][1].getAttribute("aria-selected") === "true"`, 3000));
  }

  check("category pills match the photos", JSON.stringify(pills) === JSON.stringify(["Overview", "Exterior", "Interior", "Dashboard"]), (pills || []).join(", "));
  await click(`document.querySelector('[role=group][aria-label="Colours"] button[aria-label="E2E Red"]')`);
  check("picking a colour names it", await waitFor(`document.body.innerText.includes("Colour: E2E Red")`, 3000));
  check("gallery swaps to that colour's 2 photos", await waitFor(`document.querySelectorAll('[aria-label="Thumbnails"] button').length === 2 && document.body.innerText.includes("1 / 2 · E2E Red")`, 3000));
  await click(`document.querySelector('[role=group][aria-label="Colours"] button[aria-label="E2E Blue"]')`);
  check("colour without photos falls back to general photos", await waitFor(`document.querySelectorAll('[aria-label="Thumbnails"] button').length === 3`, 3000));

  await click(`document.querySelector('button[aria-label="View fullscreen"]')`);
  check("lightbox opens", await waitFor(`document.querySelector('[role=dialog][aria-modal=true] [aria-label="Close photos"]')`, 5000));
  await click(`document.querySelector('[role=dialog] button[aria-label="Zoom in"]')`);
  check("lightbox zooms", await waitFor(`/scale\\(1\\.5\\)/.test(document.querySelector('[role=dialog] [style*="scale"]')?.style.transform ?? "")`, 3000));
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  check("Esc closes the lightbox", await waitFor(`!document.querySelector('[role=dialog][aria-modal=true] [aria-label="Close photos"]')`, 3000));

  // 3. No 3D assets requested anywhere
  const bad = no3dRequests();
  check("no 3D asset requests", bad.length === 0, bad.slice(0, 3).join(", "));
} catch (e) {
  check("e2e run", false, String(e));
} finally {
  if (modelId) {
    try {
      // Admin delete first (soft delete + revalidates listings), then remove the row for good.
      await api("DELETE", `/api/admin/vehicles?id=${encodeURIComponent(modelId)}`);
      const { PrismaClient } = await import("@prisma/client");
      const prisma = new PrismaClient();
      await prisma.model.delete({ where: { id: modelId } });
      await prisma.$disconnect();
      check("temporary car deleted", true);
    } catch (e) {
      check("temporary car deleted", false, String(e));
    }
  }
  if (slideId) {
    const del = await api("DELETE", `/api/admin/hero-slides/${slideId}`).catch(() => null);
    check("test hero slide deleted", del?.status === 200, `HTTP ${del?.status}`);
  }
  try {
    ws?.close();
  } catch {}
  chrome.kill();
  await sleep(300);
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {}
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
}
