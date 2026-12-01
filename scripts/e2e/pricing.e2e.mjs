// E2E: location-based on-road pricing through the real UI, with its own fixtures (no sample data).
//
//   node --env-file=.env scripts/e2e/pricing.e2e.mjs [baseUrl]   (default http://localhost:3000)
//
// Fixtures (all removed at the end, newest first):
//   - 2 e2e admin accounts (maker + checker; see lib.mjs)
//   - brand + car (admin APIs) with a unique body type and a 7777 cc engine
//   - RTO offices MH999 / TG999 / AP999, linked as NON-default RTOs to PINs 400001 / 500001 / 516001 (admin API)
//   - road tax + registration rules for MH and TG, scoped to the test body type at priority 917 (admin API;
//     created by the maker, verified by the checker); an AP road-tax rule left as DRAFT (must never apply)
//   - insurance OD estimate rules (MH, TG) + a third-party rate, both for 7777 cc only (Prisma: no admin API yet)
// Reference data needed: India Post PIN codes and cities (npm run import:pincodes).
//
// Checks:
//  1. Changing location in the header (PIN → RTO → Save) re-prices the listing card.
//  2. The model page price + breakdown sheet show the chosen RTO, a source on every line and a total.
//  3. Andhra Pradesh (only a DRAFT road-tax rule) shows INCOMPLETE — no made-up total.
//  4. Two-person rule: the maker cannot verify their own rule.
import { RUN, api, check, click, e2eAdmins, finish, goto, js, loginAs, onCleanup, prisma, selectValue, send, skip, sleep, startBrowser, type, waitFor } from "./lib.mjs";

const BODY = `E2E Body ${RUN}`;
const CC = 7777;
const PRIORITY = 917;
const RULE_SOURCE = "E2E fixture — not a real notification";
const LOC = {
  MH: { pin: "400001", rto: "MH999", roadTax: 0.11, reg: 600 },
  TG: { pin: "500001", rto: "TG999", roadTax: 0.13, reg: 700 },
  AP: { pin: "516001", rto: "AP999" },
};

const cardPrice = (href) => js(`(() => { const a = document.querySelector('a[href="${href}"]'); const c = a?.closest("div.group"); return c?.querySelector(".text-base.font-bold")?.textContent ?? null; })()`);

async function setLocationViaHeader(pin, rto) {
  await click(`document.querySelector('header button[aria-label^="Change city"]')`);
  if (!(await waitFor(`document.querySelector('[role=dialog] input[inputmode=numeric]')`))) return false;
  await type(`document.querySelector('[role=dialog] input[inputmode=numeric]')`, pin);
  await click(`[...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent.includes("Look up"))`);
  const rtoSelect = `[...document.querySelectorAll('[role=dialog] select')].find(s => [...s.options].some(o => o.value === "${rto}"))`;
  if (!(await waitFor(rtoSelect, 15000))) return false;
  await selectValue(rtoSelect, rto);
  await click(`[...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent.includes("Save location"))`);
  // The cookie banner is also role=dialog (and stays until answered): wait for the location dialog only.
  return waitFor(`!document.querySelector('[role=dialog]:not([data-cookie-banner])')`, 15000);
}

async function openBreakdown() {
  await click(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === "View price breakup")`);
  if (!(await waitFor(`document.querySelector('[role=dialog] dl')`, 20000))) return null;
  return js(`(() => {
    const d = document.querySelector('[role=dialog]:not([data-cookie-banner])');
    const lines = [...d.querySelectorAll('dl > div')];
    return { text: d.innerText, lines: lines.length, withSource: lines.filter(l => [...l.querySelectorAll('[role=tooltip]')].some(t => t.textContent.includes("Source:"))).length };
  })()`);
}

try {
  // ── Reference data present? ──
  for (const [state, l] of Object.entries(LOC)) {
    const n = await prisma.pinCode.count({ where: { pin: l.pin, stateCode: state } });
    if (!n) throw new Error(`PIN ${l.pin} (${state}) not found — run \`npm run import:pincodes\` first`);
  }
  const mhCity = await prisma.city.findFirst({ where: { stateCode: "MH" }, orderBy: [{ isPopular: "desc" }, { name: "asc" }], select: { slug: true } });
  if (!mhCity) throw new Error("No Maharashtra city found — run `npm run import:pincodes` first");
  // The RTO admin API upserts by code: never overwrite a real office that happens to use a test code.
  const clash = await prisma.rtoOffice.findMany({ where: { code: { in: Object.values(LOC).map((l) => l.rto) }, NOT: { name: { startsWith: "E2E RTO" } } }, select: { code: true } });
  if (clash.length) throw new Error(`RTO code(s) ${clash.map((c) => c.code).join(", ")} belong to real offices; pick other test codes`);

  await startBrowser();
  await goto("/");
  const [maker, checker] = await e2eAdmins(["maker", "checker"]);
  await loginAs(maker);

  // ── Brand + car (admin APIs) ──
  const brandRes = await api("POST", "/api/admin/brands", { name: `E2E Pricing ${RUN}`, type: "CAR", country: "India", about: "Temporary e2e brand." });
  const brand = brandRes?.body?.brand;
  if (!check("admin creates a brand", brandRes?.status === 200 && brand, brandRes?.body?.error)) throw new Error("brand");
  const modelSlug = `e2e-pricing-${RUN}`;
  const modelRes = await api("POST", "/api/admin/catalog", {
    type: "CAR",
    brandId: brand.id,
    name: "E2E Pricing Car",
    slug: modelSlug,
    bodyType: BODY,
    segment: "E2E",
    status: "LAUNCHED",
    summary: "Temporary e2e model for the pricing test.",
    powertrains: [{ fuel: "PETROL", engineName: "E2E 7.8L", engineCc: CC, transmissions: [{ type: "MANUAL", gears: 5 }] }],
    variants: [{ name: "Base", fuel: "Petrol", transmission: "Manual", exShowroomPrice: 1_000_000, isBase: true }],
    media: [{ kind: "EXTERIOR", url: "https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&w=1200&q=70", alt: "Front", order: 1 }],
  });
  const model = modelRes?.body?.model;
  // Cascade: deleting the brand deletes the model, variants, colours and media. Snapshots have no FK → delete by variant.
  onCleanup("delete test brand + car (admin API) and its price snapshots", async () => {
    const variants = model ? await prisma.variant.findMany({ where: { modelId: model.id }, select: { id: true } }) : [];
    await prisma.onroadPriceSnapshot.deleteMany({ where: { variantId: { in: variants.map((v) => v.id) } } });
    if (model) await api("DELETE", `/api/admin/vehicles?id=${encodeURIComponent(model.id)}`); // revalidates listings
    const r = await api("DELETE", `/api/admin/brands?id=${encodeURIComponent(brand.id)}`);
    if (r?.status !== 200) throw new Error(r?.body?.error ?? `HTTP ${r?.status}`);
  });
  if (!check("admin creates a car with a 7777 cc engine", modelRes?.status === 200 && model, modelRes?.body?.error)) throw new Error("model");

  // ── Insurance estimate fixtures (Prisma: no admin API for insurance rates yet) ──
  const effectiveFrom = new Date(Date.now() - 86_400_000);
  const od = await Promise.all(
    ["MH", "TG"].map((stateCode) =>
      prisma.insuranceOdEstimateRule.create({
        data: { vehicleType: "CAR", stateCode, ccFrom: CC, ccTo: CC, fuels: [], ratePct: 2.5, depreciationPct: 5, includesTp: false, gstPct: 18, effectiveFrom, source: RULE_SOURCE },
      }),
    ),
  );
  const tp = await prisma.insuranceTpRate.create({
    data: { vehicleType: "CAR", unit: "CC", rangeFrom: CC, rangeTo: CC, termYears: 3, premiumPaise: 1_000_000n, effectiveFrom, source: RULE_SOURCE },
  });
  onCleanup("delete insurance fixtures", async () => {
    await prisma.insuranceOdEstimateRule.deleteMany({ where: { id: { in: od.map((o) => o.id) } } });
    await prisma.insuranceTpRate.delete({ where: { id: tp.id } });
  });

  // ── RTO offices + non-default PIN links (admin API) ──
  for (const [stateCode, l] of Object.entries(LOC)) {
    const r = await api("POST", "/api/admin/pricing/rtos", { code: l.rto, name: `E2E RTO ${stateCode}`, stateCode });
    onCleanup(`delete RTO ${l.rto}`, async () => {
      await prisma.pinRtoMap.deleteMany({ where: { rtoCode: l.rto } });
      await prisma.rtoOffice.deleteMany({ where: { code: l.rto, name: `E2E RTO ${stateCode}` } });
      await api("PATCH", "/api/admin/pricing/rtos", { pin: l.pin, rtoCode: l.rto, remove: true }); // no-op that busts the pricing cache
    });
    const m = await api("PATCH", "/api/admin/pricing/rtos", { pin: l.pin, rtoCode: l.rto, isDefault: false });
    check(`admin creates RTO ${l.rto} for PIN ${l.pin}`, r?.status === 200 && m?.status === 200, r?.body?.error ?? m?.body?.error);
  }

  // ── Pricing rules: maker creates, checker verifies ──
  const ruleBase = { vehicleType: "CAR", fuels: [], usage: "PRIVATE", conditions: { body_types: [BODY] }, effectiveFrom: effectiveFrom.toISOString(), priority: PRIORITY, sourceTitle: RULE_SOURCE, label: `E2E ${RUN}` };
  const ruleIds = [];
  const createRule = async (data) => {
    const r = await api("POST", "/api/admin/pricing/rules", { ...ruleBase, ...data });
    if (r?.body?.rule?.id) ruleIds.push(r.body.rule.id);
    return r;
  };
  onCleanup("delete test pricing rules", async () => {
    await prisma.pricingRule.deleteMany({ where: { id: { in: ruleIds } } }); // cache busted by the RTO cleanup that runs next
  });
  const toVerify = [];
  for (const s of ["MH", "TG"]) {
    const tax = await createRule({ component: "ROAD_TAX", stateCode: s, calc: { type: "percent", base: "EX_SHOWROOM", rate: LOC[s].roadTax } });
    const reg = await createRule({ component: "REGISTRATION", stateCode: s, calc: { type: "fixed", amount: LOC[s].reg } });
    check(`maker creates ${s} road tax + registration drafts`, tax?.status === 200 && reg?.status === 200, tax?.body?.error ?? reg?.body?.error);
    toVerify.push(tax?.body?.rule?.id, reg?.body?.rule?.id);
  }
  const apDraft = await createRule({ component: "ROAD_TAX", stateCode: "AP", calc: { type: "percent", base: "EX_SHOWROOM", rate: 0.12 } });
  check("maker creates an AP road-tax draft (left unverified)", apDraft?.status === 200, apDraft?.body?.error);

  const self = await api("PATCH", "/api/admin/pricing/rules", { action: "verify", id: toVerify[0], retireOverlapping: false });
  check("maker cannot verify their own rule (two-person rule)", self?.status === 409 && /second person/i.test(self?.body?.error ?? ""), self?.body?.error);

  await loginAs(checker);
  let verified = 0;
  for (const id of toVerify) {
    const r = await api("PATCH", "/api/admin/pricing/rules", { action: "verify", id, retireOverlapping: false });
    if (r?.status === 200) verified++;
    else console.log(`      verify ${id}: HTTP ${r?.status} ${r?.body?.error ?? ""}`);
  }
  check("checker verifies the MH + TG rules", verified === toVerify.length, `${verified}/${toVerify.length}`);

  // ── 1. Listing re-prices on location change ──
  const modelHref = `/${brand.slug}-cars/${modelSlug}`;
  const sel = await api("POST", "/api/v1/locations/select", { city_slug: mhCity.slug, pin: LOC.MH.pin, rto_code: LOC.MH.rto });
  check("start location: Maharashtra (MH999)", sel?.status === 200, sel?.body?.error);
  await goto(`/${brand.slug}-cars`);
  const before = await cardPrice(modelHref);
  check("listing card is priced (MH)", /₹/.test(before ?? ""), before ?? "no card");

  check("header location change saved (PIN 500001 → TG999)", await setLocationViaHeader(LOC.TG.pin, LOC.TG.rto));
  const changed = await waitFor(`(() => { const a = document.querySelector('a[href="${modelHref}"]'); const t = a?.closest("div.group")?.querySelector(".text-base.font-bold")?.textContent; return t && t !== ${JSON.stringify(before)}; })()`, 15000);
  check("listing price updated after location change", changed, `${before} → ${await cardPrice(modelHref)}`);

  // ── 2. Model page + breakdown ──
  await goto(modelHref);
  check("model page shows the chosen RTO", await js(`document.body.innerText.includes("TG999")`));
  const sheet = await openBreakdown();
  check("breakdown sheet opens", !!sheet);
  check("breakdown sheet shows RTO TG999", sheet?.text.includes("TG999"));
  check("every breakdown line has a source", sheet && sheet.lines > 0 && sheet.withSource === sheet.lines, sheet ? `${sheet.withSource}/${sheet.lines}` : "");
  check("breakdown shows an on-road total", /On-road price[\s\S]*₹/.test(sheet?.text ?? ""));
  check("breakdown uses the TG road tax (13% of ₹10,00,000)", /1,30,000/.test(sheet?.text ?? ""));

  // ── 3. Andhra Pradesh: only a DRAFT rule → INCOMPLETE ──
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await sleep(300);
  const realApRoadTax = await prisma.pricingRule.count({
    where: { status: "ACTIVE", component: "ROAD_TAX", OR: [{ stateCode: "AP" }, { stateCode: null }], AND: [{ OR: [{ vehicleType: "CAR" }, { vehicleType: null }] }], id: { notIn: ruleIds } },
  });
  check("header location change saved (PIN 516001 → AP999)", await setLocationViaHeader(LOC.AP.pin, LOC.AP.rto));
  if (realApRoadTax > 0) {
    skip("Andhra Pradesh INCOMPLETE checks", `${realApRoadTax} active AP/national road-tax rule(s) exist, so AP is no longer a state without rules`);
  } else {
    await goto(modelHref);
    const ap = (await openBreakdown())?.text ?? "";
    check("AP: road tax reported as not available (draft rule ignored)", ap.includes("Road tax for Andhra Pradesh not available yet"));
    check("AP: no on-road total shown", ap.includes("Not available"));
    check("AP: RTO AP999 shown", ap.includes("AP999"));
  }
} catch (e) {
  check("e2e run", false, String(e?.message ?? e));
} finally {
  await finish();
}
