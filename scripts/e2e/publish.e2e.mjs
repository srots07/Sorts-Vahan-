// E2E: Admin → Cars → "Publish selected" for DRAFT models without prices, and how they appear publicly.
//
//   npm run test:e2e:publish [baseUrl]   (node --import tsx --env-file=.env scripts/e2e/publish.e2e.mjs)
//
// Fixtures (removed at the end): an e2e admin with 2FA (see lib.mjs), a brand (admin API), and two variant-less
// DRAFT cars like the data-pack import creates (Prisma: no admin API creates a model without variants), one listed
// as LAUNCHED (electric) and one as UPCOMING.
//
// Checks:
//  1. The publish API rejects anonymous callers.
//  2. In the admin UI: brand filter → select all → Publish selected → confirm → both go live with the listed status.
//  3. Public pages: "Price coming soon" + brand-logo tile on /electric and /upcoming-cars; the model page shows
//     "Price coming soon" and no breakup; setting a budget hides the unpriced car.
//  4. Publishing again skips models that are no longer drafts.
import { packDataSource } from "../../src/modules/catalog/pack-meta.ts";
import { RUN, api, check, click, dialogs, e2eAdmins, finish, goto, js, loginAs, onCleanup, prisma, selectValue, sleep, startBrowser, waitFor } from "./lib.mjs";

const card = (name) => `[...document.querySelectorAll("div.group")].find(c => c.textContent.includes(${JSON.stringify(name)}))`;

try {
  await startBrowser();
  await goto("/");

  const anon = await api("POST", "/api/admin/vehicles/publish", { ids: ["x"] });
  check("publish API rejects anonymous callers", anon?.status === 401, `HTTP ${anon?.status}`);

  const [admin] = await e2eAdmins(["maker"]);
  await loginAs(admin);

  const brandRes = await api("POST", "/api/admin/brands", { name: `E2E Publish ${RUN}`, types: ["CAR"], country: "India", about: "Temporary e2e brand." });
  const brand = brandRes?.body?.brand;
  if (!check("admin creates a brand", brandRes?.status === 200 && brand, brandRes?.body?.error)) throw new Error("brand");
  onCleanup("delete test brand + its cars (admin API; cascades)", async () => {
    const r = await api("DELETE", `/api/admin/brands?id=${encodeURIComponent(brand.id)}`);
    if (r?.status !== 200) throw new Error(r?.body?.error ?? `HTTP ${r?.status}`);
  });

  const mk = (name, upcoming, fuel) =>
    prisma.model.create({
      data: {
        brandId: brand.id,
        type: "CAR",
        name,
        slug: `e2e-pub-${upcoming ? "up" : "ev"}-${RUN}`,
        bodyType: "SUV",
        segment: "SUV",
        status: "DRAFT",
        isSample: false,
        summary: `${name}: temporary e2e model.`,
        dataSource: packDataSource({ upcoming, expectedLaunch: upcoming ? "Mar 2027" : null, fuel }),
      },
      select: { id: true, slug: true },
    });
  const ev = await mk("E2E Launch EV", false, "Electric");
  const up = await mk("E2E Upcoming", true, "Petrol");

  // ── Admin UI ──
  await goto("/admin");
  check("admin dashboard opens with a 2FA-verified session", await waitFor(`[...document.querySelectorAll("button")].some(b => /^Cars \\(/.test(b.textContent.trim()))`, 20000));
  await click(`[...document.querySelectorAll("button")].find(b => /^Cars \\(/.test(b.textContent.trim()))`);
  await waitFor(`document.querySelector('select[aria-label="Filter by brand"]')`, 10000);
  await selectValue(`document.querySelector('select[aria-label="Filter by brand"]')`, brand.name);
  check("brand filter shows only the 2 test drafts", await waitFor(`document.querySelectorAll('input[aria-label^="Select E2E"], input[aria-label^="Select ${brand.name}"]').length === 2`, 5000));
  await click(`document.querySelector('input[aria-label^="Select all"]')`);
  check('"Publish selected (2)" is enabled', await waitFor(`[...document.querySelectorAll("button")].some(b => b.textContent.includes("Publish selected (2)") && !b.disabled)`, 5000));
  await click(`[...document.querySelectorAll("button")].find(b => b.textContent.includes("Publish selected (2)"))`);
  check("success message: 1 launched, 1 upcoming", await waitFor(`document.body.innerText.includes("Published 2 models (1 launched, 1 upcoming)")`, 20000));
  check("confirm dialog warned about missing prices", dialogs.some((d) => /2 have no variants yet and will show "Price coming soon"/.test(d)), dialogs.join(" | "));

  const rows = await prisma.model.findMany({ where: { id: { in: [ev.id, up.id] } }, select: { id: true, status: true } });
  const status = Object.fromEntries(rows.map((r) => [r.id, r.status]));
  check("database: listed statuses applied", status[ev.id] === "LAUNCHED" && status[up.id] === "UPCOMING", JSON.stringify(status));
  check("audit: one MODEL_PUBLISH per model", (await prisma.auditLog.count({ where: { action: "MODEL_PUBLISH", entityId: { in: [ev.id, up.id] } } })) === 2);

  // ── Public pages ──
  await goto("/electric");
  // Unpriced cars sort last, so load every page of the listing before looking for the card.
  await waitFor(`document.querySelector("div.group")`, 10000);
  while (await click(`[...document.querySelectorAll("button")].find(b => b.textContent.includes("Load More"))`)) await sleep(300);
  check("/electric lists the unpriced EV (fuel from its data source)", await waitFor(`${card("E2E Launch EV")}`, 10000));
  check('card says "Price coming soon"', await js(`${card("E2E Launch EV")}?.textContent.includes("Price coming soon")`));
  check("card shows the brand logo on a white tile, not a stock photo", await js(`!!${card("E2E Launch EV")}?.querySelector('[data-thumb="logo"]')`));
  // The budget slider is in the "Filters" popup.
  await click(`[...document.querySelectorAll("button")].find(b => b.textContent.trim().startsWith("Filters"))`);
  check("filters popup has a budget slider", await waitFor(`document.querySelector("input[type=range]")`, 5000));
  await js(`(() => { const r = document.querySelector('input[type=range]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set; set.call(r, r.min); r.dispatchEvent(new Event("input", { bubbles: true })); r.dispatchEvent(new Event("change", { bubbles: true })); return true; })()`);
  check("setting a budget hides the unpriced car", await waitFor(`!${card("E2E Launch EV")}`, 5000));

  await goto("/upcoming-cars");
  check("/upcoming-cars lists the model the pack listed as UPCOMING", await waitFor(`document.body.innerText.includes("E2E Upcoming")`, 10000));

  await goto(`/${brand.slug}-cars/${ev.slug}`);
  check('model page: "Price coming soon"', await waitFor(`document.body.innerText.includes("Price coming soon") && document.body.innerText.includes("confirming variants and prices")`, 10000));
  check("model page: no price breakup", await js(`![...document.querySelectorAll("button")].some(b => b.textContent.trim() === "View price breakup")`));

  const again = await api("POST", "/api/admin/vehicles/publish", { ids: [ev.id, up.id] });
  check("publishing again skips non-drafts", again?.status === 200 && again.body.published === 0 && again.body.skipped.length === 2, JSON.stringify(again?.body));
} catch (e) {
  check("e2e run", false, String(e?.message ?? e));
} finally {
  await finish();
}
