import { describe, expect, it } from "vitest";
import { isPublicSpec, specLabel, specValue, specWinners } from "../spec-labels";

describe("spec labels", () => {
  it("names fields with units and hides internal ones", () => {
    expect(specLabel("kerbWeightKg")).toBe("Kerb weight (kg)");
    expect(specLabel("finalDrive")).toBe("Final drive");
    expect(isPublicSpec("sourceUrl")).toBe(false);
    expect(specValue(true)).toBe("Yes");
  });

  it("picks winners only where a direction exists and both sides have data", () => {
    expect(specWinners("powerBhp", [113, 86])).toEqual([0]);
    expect(specWinners("zeroTo100s", [9.5, 12])).toEqual([0]);
    expect(specWinners("gstRatePct", [40, 18])).toEqual([]);
    expect(specWinners("kerbWeightKg", [1280, 1030])).toEqual([]);
    expect(specWinners("bootSpaceL", [undefined, 366])).toEqual([]);
  });
});
