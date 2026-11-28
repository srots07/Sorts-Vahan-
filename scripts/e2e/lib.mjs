// Shared e2e harness: headless Chrome over the DevTools protocol (no deps), check/report, admin API calls,
// temporary e2e admin accounts and a cleanup stack. Used by pricing.e2e.mjs and media.e2e.mjs.
//
// Suites never depend on sample data. They create what they need through the admin APIs (Prisma only where no
// admin API exists) and remove it in `finish()`, newest first. Reference data (India Post PIN codes, cities) must be
// imported (`npm run import:pincodes`); suites check for it up front and say so.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import bcrypt from "bcryptjs";
import { Prisma, PrismaClient } from "@prisma/client";

export const BASE = process.argv[2] || "http://localhost:3000";
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const prisma = new PrismaClient();
/** Unique per run: fixture names, slugs and emails carry it. */
export const RUN = `${Date.now().toString(36)}${randomBytes(2).toString("hex")}`;

const PORT = 9400 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(path.join(tmpdir(), "sv-e2e-"));
let chrome;
let ws;
let seq = 0;
const pending = new Map();
const results = [];
const cleanups = [];
export const requested = [];

export function check(name, ok, detail = "") {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  return !!ok;
}
export function skip(name, why) {
  console.log(`SKIP  ${name} — ${why}`);
}
/** Register an undo step; run in reverse order by finish(), even after a failure. */
export function onCleanup(label, fn) {
  cleanups.push({ label, fn });
}

export async function startBrowser() {
  chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--headless=new", "--no-first-run", "--window-size=1280,900", "about:blank"], { stdio: "ignore" });
  for (let i = 0; i < 60; i++) {
    await sleep(200);
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (!page) continue;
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
      await send("Page.enable");
      await send("Runtime.enable");
      await send("Network.enable");
      return;
    } catch {}
  }
  throw new Error(`Chrome did not start (CHROME_PATH=${CHROME})`);
}

export const send = (method, params = {}) =>
  new Promise((res) => {
    const id = ++seq;
    pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });
export const js = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
export async function waitFor(expr, timeout = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await js(`(() => { try { return !!(${expr}) } catch { return false } })()`)) return true;
    await sleep(250);
  }
  return false;
}
export async function goto(p) {
  await send("Page.navigate", { url: BASE + p });
  await waitFor(`document.readyState === "complete"`);
  await sleep(1200);
}
export const click = (selectorExpr) => js(`(() => { const el = ${selectorExpr}; if (!el) return false; el.scrollIntoView({block:"center"}); el.click(); return true; })()`);
export async function type(selectorExpr, text) {
  await js(`(() => { const el = ${selectorExpr}; el.focus(); el.select && el.select(); return true; })()`);
  await send("Input.insertText", { text });
}
/** Set a React-controlled <select> and fire the change event React listens for. */
export const selectValue = (selectorExpr, value) =>
  js(`(() => { const el = ${selectorExpr}; if (!el) return false; const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set; set.call(el, ${JSON.stringify(value)}); el.dispatchEvent(new Event("change", { bubbles: true })); return el.value === ${JSON.stringify(value)}; })()`);
/** fetch() from inside the page, so the browser's session cookie is used. */
export const api = (method, url, body) =>
  js(
    `fetch(${JSON.stringify(url)}, { method: ${JSON.stringify(method)}, headers: { "Content-Type": "application/json" }, body: ${body === undefined ? "undefined" : JSON.stringify(JSON.stringify(body))} }).then(async r => ({ status: r.status, body: await r.json().catch(() => null) }))`,
  );

/**
 * Two fixed e2e service accounts (ADMIN), e.g. a maker and a checker for two-person verification.
 * Each run sets a fresh random password, and finish() scrambles it again, so they cannot be used between runs.
 * They are kept (not deleted) because audit-log rows reference them.
 */
export async function e2eAdmins(names = ["maker", "checker"]) {
  const users = [];
  for (const n of names) {
    const password = randomBytes(18).toString("base64url");
    const email = `e2e-${n}@e2e.invalid`;
    const passwordHash = await bcrypt.hash(password, 8);
    await prisma.user.upsert({
      where: { email },
      create: { email, name: `E2E ${n} (automated tests)`, passwordHash, role: "ADMIN" },
      update: { passwordHash, role: "ADMIN", registrationLocation: Prisma.DbNull },
    });
    users.push({ email, password });
  }
  onCleanup("lock e2e admin accounts", async () => {
    for (const u of users) await prisma.user.update({ where: { email: u.email }, data: { passwordHash: await bcrypt.hash(randomBytes(32).toString("hex"), 8), registrationLocation: Prisma.DbNull } });
  });
  return users;
}
export async function loginAs(user) {
  const r = await api("POST", "/api/auth/login", user);
  if (r?.status !== 200) throw new Error(`login ${user.email} failed: HTTP ${r?.status}`);
}

export async function finish() {
  for (const c of cleanups.reverse()) {
    try {
      await c.fn();
      check(`cleanup: ${c.label}`, true);
    } catch (e) {
      check(`cleanup: ${c.label}`, false, String(e?.message ?? e));
    }
  }
  try {
    ws?.close();
  } catch {}
  chrome?.kill();
  await prisma.$disconnect().catch(() => {});
  await sleep(300);
  try {
    rmSync(profile, { recursive: true, force: true });
  } catch {}
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} checks passed`);
  process.exit(failed ? 1 : 0);
}
