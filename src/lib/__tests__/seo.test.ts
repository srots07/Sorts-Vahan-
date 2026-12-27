import { describe, expect, it } from "vitest";
import { DESCRIPTION_MAX, fitDescription, fitTitle, pageMeta, SITE_NAME } from "../seo";

const meta = (title: string) => pageMeta({ title, description: "d", path: "/x" }).title;

describe("fitTitle", () => {
  it("keeps the detailed title when it fits with the site name", () => {
    expect(fitTitle("Tata Nexon Price in Mumbai, Photos & Specs", "Tata Nexon Price")).toBe("Tata Nexon Price in Mumbai, Photos & Specs");
  });

  it("falls back to a shorter title, then to the last one", () => {
    const name = "Hero MotoCorp Splendor Plus";
    expect(fitTitle(`${name} Price in Mumbai, Photos & Specs`, `${name} Price & Specs`, `${name} Price`)).toBe(`${name} Price & Specs`);
    expect(fitTitle("a".repeat(80), "b".repeat(70))).toBe("b".repeat(70));
  });
});

describe("fitDescription", () => {
  it("adds only the sentences that fit", () => {
    expect(fitDescription("Base.", "One.", "x".repeat(DESCRIPTION_MAX), "Two.")).toBe("Base. One. Two.");
  });
});

describe("pageMeta title", () => {
  it("leaves the site name to the layout when there is room", () => {
    expect(meta("Tata Nexon Price")).toBe("Tata Nexon Price");
  });

  it("drops the site name when it is already there or would not fit", () => {
    expect(meta(`About ${SITE_NAME}`)).toEqual({ absolute: `About ${SITE_NAME}` });
    expect(meta("n".repeat(50))).toEqual({ absolute: "n".repeat(50) });
  });
});
