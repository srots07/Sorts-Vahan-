import { describe, expect, it } from "vitest";
import { kwFromBhp } from "../specs";

describe("kwFromBhp", () => {
  it("converts bhp to kW for electric vehicles only", () => {
    expect(kwFromBhp({ powerBhp: 201.2 }, "Electric")).toBe(150);
    expect(kwFromBhp({ powerBhp: 201.2 }, "Petrol")).toBeNull();
    expect(kwFromBhp({}, "Electric")).toBeNull();
    expect(kwFromBhp(null, "Electric")).toBeNull();
  });
});
