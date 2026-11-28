// Local / CI pipeline: lint → typecheck → unit → migrate deploy → build → e2e (pricing, media).
// Stops at the first failing step. Needs .env (Neon DATABASE_URL / DIRECT_URL, AUTH_SECRET) and Chrome for e2e.
//
//   npm run ci                 full pipeline
//   npm run ci -- --no-e2e     skip the build + e2e steps
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const PORT = Number(process.env.CI_PORT || 3100);
const BASE = `http://localhost:${PORT}`;
const noE2e = process.argv.includes("--no-e2e");
const isWin = process.platform === "win32";
const envFile = existsSync(".env") ? ["--env-file=.env"] : [];

const steps = [
  ["lint", "npx", ["eslint"]],
  ["typecheck", "npx", ["tsc", "--noEmit", "-p", "."]],
  ["unit", "node", ["scripts/vitest.mjs", "run"]],
  ["migrate deploy", "npx", ["prisma", "migrate", "deploy"]],
  ...(noE2e
    ? []
    : [
        ["build", "npx", ["next", "build"]],
        ["e2e", null, null],
      ]),
];

function run(label, cmd, args) {
  console.log(`\n▶ ${label}: ${cmd} ${args.join(" ")}`);
  const t0 = Date.now();
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: isWin });
  const ok = r.status === 0;
  console.log(`${ok ? "✔" : "✖"} ${label} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  return ok;
}

function killTree(child) {
  if (!child?.pid) return;
  if (isWin) spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  else {
    try {
      process.kill(-child.pid, "SIGTERM");
    } catch {}
  }
}

async function e2e() {
  console.log(`\n▶ e2e: next start -p ${PORT}`);
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], { stdio: ["ignore", "inherit", "inherit"], shell: isWin, detached: !isWin });
  try {
    let up = false;
    for (let i = 0; i < 120 && !up; i++) {
      await new Promise((r) => setTimeout(r, 500));
      up = await fetch(BASE).then((r) => r.ok, () => false);
    }
    if (!up) {
      console.log("✖ e2e: server did not start");
      return false;
    }
    for (const suite of ["pricing", "media", "publish", "admin-2fa"]) {
      if (!run(`e2e:${suite}`, "node", ["--import", "tsx", ...envFile, `scripts/e2e/${suite}.e2e.mjs`, BASE])) return false;
    }
    return true;
  } finally {
    killTree(server);
  }
}

for (const [label, cmd, args] of steps) {
  const ok = label === "e2e" ? await e2e() : run(label, cmd, args);
  if (!ok) {
    console.log(`\nCI failed at: ${label}`);
    process.exit(1);
  }
}
console.log("\nCI passed");
