// Launches Vitest from a cwd with an uppercase drive letter.
// On Windows, a lowercase drive cwd ("c:\sv") makes Vitest load two copies of its runner and every
// test fails with "Cannot read properties of undefined (reading 'config')".
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";

const cwd = process.cwd().replace(/^([a-z]):/, (_, d) => `${d.toUpperCase()}:`);
const require = createRequire(path.join(cwd, "package.json"));
const bin = path.join(path.dirname(require.resolve("vitest/package.json")), "vitest.mjs");
const r = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], { cwd, stdio: "inherit" });
process.exit(r.status ?? 1);
