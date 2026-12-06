import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import path from "path";

// Run tests via `npm test` (scripts/vitest.mjs) — it fixes a Windows drive-letter casing issue.
const normalise = (p: string) => p.replace(/^([a-z]):/, (_, d: string) => `${d.toUpperCase()}:`);
const srcDir = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  test: {
    environment: "node",
    // Unit tests never touch the DB; env.ts fills placeholders (validation itself is tested in env.test.ts).
    env: { SKIP_ENV_VALIDATION: "1" },
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": normalise(path.resolve(srcDir)),
    },
  },
});
