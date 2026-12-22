import { describe, expect, it } from "vitest";
import { safeNext } from "../safe-next";

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/admin")).toBe("/admin");
    expect(safeNext("/hyundai-cars/creta?tab=variants#x")).toBe("/hyundai-cars/creta?tab=variants#x");
  });
  it("rejects anything that can leave the site", () => {
    for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "evil.com", "/%0d%0a" + "\n", "/a\\b", "http:/evil.com"]) {
      expect(safeNext(bad)).toBe("/");
    }
  });
  it("falls back for empty or oversized values", () => {
    expect(safeNext(null)).toBe("/");
    expect(safeNext("")).toBe("/");
    expect(safeNext("/" + "a".repeat(600))).toBe("/");
    expect(safeNext("https://x.com", "/account")).toBe("/account");
  });
});
