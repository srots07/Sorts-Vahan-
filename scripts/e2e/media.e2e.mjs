// E2E: image-only hero + model gallery (no 3D), driven through the real UI in local Chrome. Own fixtures, no sample data.
//
//   node --env-file=.env scripts/e2e/media.e2e.mjs [baseUrl]   (default http://localhost:3000)
//
// Fixtures (removed at the end): an e2e admin account (see lib.mjs), a hero slide, a brand + car with
// general and colour-tagged photos (admin APIs).
//
// Checks:
//  1. Home hero: the admin-created slide (headline + CTA) shows above the search card.
//  2. Model page: category pills, thumbnails, colour swatch swaps photos, fullscreen lightbox (zoom, Esc).
//  3. No WebGL: no <canvas>, no .glb/.gltf/draco/basis/.hdr requests.
import { RUN, api, check, click, e2eAdmins, finish, goto, js, loginAs, onCleanup, requested, send, startBrowser, waitFor } from "./lib.mjs";

const IMG = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=70`;

try {
  await startBrowser();
  await goto("/");
  const [admin] = await e2eAdmins(["maker"]);
  await loginAs(admin);

  // 1. Home hero managed in admin
  const headline = `E2E hero ${RUN}`;
  const created = await api("POST", "/api/admin/hero-slides", {
    imageDesktop: "/brand/hero-banner.jpg",
    alt: "E2E hero banner",
    headline,
    ctaLabel: "See offers",
    link: "/offers",
    order: 0,
  });
  const slideId = created?.body?.slide?.id ?? null;
  if (slideId) onCleanup("delete test hero slide (admin API)", async () => {
    const del = await api("DELETE", `/api/admin/hero-slides/${slideId}`);
    if (del?.status !== 200) throw new Error(`HTTP ${del?.status}`);
  });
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
  const brandRes = await api("POST", "/api/admin/brands", { name: `E2E Media ${RUN}`, types: ["CAR"], country: "India", about: "Temporary e2e brand." });
  const brand = brandRes?.body?.brand;
  if (!check("admin creates a brand", brandRes?.status === 200 && brand, brandRes?.body?.error)) throw new Error("brand");
  let modelId = null;
  // Brand delete cascades to the car, its colours and media.
  onCleanup("delete test brand + car (admin API)", async () => {
    if (modelId) await api("DELETE", `/api/admin/vehicles?id=${encodeURIComponent(modelId)}`); // revalidates listings
    const r = await api("DELETE", `/api/admin/brands?id=${encodeURIComponent(brand.id)}`);
    if (r?.status !== 200) throw new Error(r?.body?.error ?? `HTTP ${r?.status}`);
  });
  const slug = `e2e-gallery-${RUN}`;
  const saved = await api("POST", "/api/admin/catalog", {
    type: "CAR",
    brandId: brand.id,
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
  const brandSlug = brand.slug;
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
  const bad = requested.filter((u) => /\.(glb|gltf|hdr|usdz)(\?|$)|draco|basis_transcoder/i.test(u));
  check("no 3D asset requests", bad.length === 0, bad.slice(0, 3).join(", "));
} catch (e) {
  check("e2e run", false, String(e?.message ?? e));
} finally {
  await finish();
}
