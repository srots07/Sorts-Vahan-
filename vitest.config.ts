import { defineConfig } from "vitest/config";
import path from "path";

// Run tests via `npm test` (scripts/vitest.mjs) — it fixes a Windows drive-letter casing issue.
const normalise = (p: string) => p.replace(/^([a-z]):/, (_, d: string) => `${d.toUpperCase()}:`);

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
  },
  resolve: {
    alias: {
      "@": normalise(path.resolve(__dirname, "./src")),
    },
  },
});
