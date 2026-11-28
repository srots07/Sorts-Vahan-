// E2E: location-based pricing, driven through the real UI in local Chrome (DevTools protocol, no deps).
//
//   node scripts/e2e/pricing.e2e.mjs [baseUrl]        (default http://localhost:3000)
//   CHROME_PATH="…/chrome.exe" to override the browser.
//
// Checks:
//  1. Changing location in the header (PIN → RTO → Save) re-prices every listing card.
//  2. The model page price + the breakdown sheet show the chosen RTO and a source on every line.
//  3. A state without rules (Andhra Pradesh / Kadapa) shows INCOMPLETE — no made-up total.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const BASE = process.argv[2] || "http://localhost:3000";
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9400 + Math.floor(Math.random() * 400);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = mkdtempSync(path.join(tmpdir(), "sv-e2e-"));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--headless=new", "--no-first-run", "--window-size=1280,900", "about:blank"], { stdio: "ignore" });

let ws;
let seq = 0;
const pending = new Map();
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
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
const goto = async (p) => {
  await send("Page.navigate", { url: BASE + p });
  await waitFor(`document.readyState === "complete"`);
  await sleep(1200);
};
async function waitFor(expr, timeout = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await js(`(() => { try { return !!(${expr}) } catch { return false } })()`)) return true;
    await sleep(250);
  }
  return false;
}
const click = (selectorExpr) => js(`(() => { const el = ${selectorExpr}; if (!el) return false; el.scrollIntoView({block:"center"}); el.click(); return true; })()`);
async function type(selectorExpr, text) {
  await js(`(() => { const el = ${selectorExpr}; el.focus(); el.select && el.select(); return true; })()`);
  await send("Input.insertText", { text });
}
const listingPrices = () => js(`[...document.querySelectorAll("a[href*='-cars/']")].map(a => a.closest("div.group")).filter(Boolean).map(c => (c.querySelector(".text-base.font-bold")||{}).textContent).filter(Boolean)`);

async function setLocationViaHeader(pin, expectRto) {
  await click(`document.querySelector('header button[aria-label^="Change city"]')`);
  if (!(await waitFor(`document.querySelector('[role=dialog] input[inputmode=numeric]')`))) return false;
  await type(`document.querySelector('[role=dialog] input[inputmode=numeric]')`, pin);
  await click(`[...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent.includes("Look up"))`);
  await waitFor(`[...document.querySelectorAll('[role=dialog] select')].some(s => s.value === "${expectRto}") || document.querySelector('[role=dialog] .text-success')`);
  await click(`[...document.querySelectorAll('[role=dialog] button')].find(b => b.textContent.includes("Save location"))`);
  return waitFor(`!document.querySelector('[role=dialog]')`, 15000);
}

try {
  await connect();
  await send("Page.enable");
  await send("Runtime.enable");

  // Start from Mumbai.
  await goto("/");
  await js(`fetch("/api/v1/locations/select", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ city_slug: "mumbai" }) }).then(r => r.ok)`);
  await goto("/new-cars");
  const before = await listingPrices();
  check("listing has priced cards (Mumbai)", before.length > 0, `${before.length} cards`);

  // 1. Header → PIN 500001 (Hyderabad) → RTO TG09 → Save
  const saved = await setLocationViaHeader("500001", "TG09");
  check("header location change saved (PIN 500001 → TG09)", saved);
  await sleep(2500);
  const after = await listingPrices();
  const changed = before.filter((p, i) => after[i] !== undefined && after[i] !== p).length;
  check("every listing price updated after location change", before.length > 0 && after.length === before.length && changed === before.length, `${changed}/${before.length} changed`);

  // 2. Model page breakdown shows RTO + source per line
  await goto("/tata-cars/nexon");
  const headerShowsRto = await js(`document.body.innerText.includes("TG09")`);
  check("model page shows the chosen RTO", headerShowsRto);
  await click(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === "View price breakup")`);
  const sheetOpen = await waitFor(`document.querySelector('[role=dialog] dl')`, 20000);
  check("breakdown sheet opens", sheetOpen);
  const sheet = await js(`(() => {
    const d = document.querySelector('[role=dialog]');
    const lines = [...d.querySelectorAll('dl > div')];
    return {
      text: d.innerText,
      lines: lines.length,
      withSource: lines.filter(l => [...l.querySelectorAll('[role=tooltip]')].some(t => t.textContent.includes("Source:"))).length,
    };
  })()`);
  check("breakdown sheet shows RTO TG09", sheet?.text.includes("TG09"));
  check("every breakdown line has a source", sheet && sheet.lines > 0 && sheet.withSource === sheet.lines, sheet ? `${sheet.withSource}/${sheet.lines}` : "");
  check("breakdown shows an on-road total", /On-road price[\s\S]*₹/.test(sheet?.text ?? ""));

  // 3. Kadapa (AP) → INCOMPLETE, no fake total
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape" });
  await goto("/");
  const savedAp = await setLocationViaHeader("516001", "AP04");
  check("header location change saved (PIN 516001 → AP04)", savedAp);
  await goto("/tata-cars/nexon");
  await click(`[...document.querySelectorAll('button')].find(b => b.textContent.trim() === "View price breakup")`);
  await waitFor(`document.querySelector('[role=dialog] dl')`, 20000);
  const ap = await js(`document.querySelector('[role=dialog]')?.innerText ?? ""`);
  check("Andhra Pradesh: road tax reported as not available", ap.includes("Road tax for Andhra Pradesh not available yet"));
  check("Andhra Pradesh: no on-road total shown", ap.includes("Not available"));
  check("Andhra Pradesh: RTO AP04 shown", ap.includes("AP04"));
} catch (e) {
  check("e2e run", false, String(e));
} finally {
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
