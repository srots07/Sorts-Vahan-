import { describe, expect, it } from "vitest";
import { COMMERCIAL_CATEGORIES, matchesCommercialCategory } from "../commercial-categories";

describe("matchesCommercialCategory", () => {
  const pickup = COMMERCIAL_CATEGORIES.pickup;

  it("includes truck pickups on the pickup page", () => {
    expect(matchesCommercialCategory({ type: "TRUCK", bodyType: "Pickup Truck" }, pickup)).toBe(true);
  });

  it("includes lifestyle pickups listed as cars on the pickup page", () => {
    expect(matchesCommercialCategory({ type: "CAR", bodyType: "Pickup" }, pickup)).toBe(true);
  });

  it("keeps other cars off the pickup page", () => {
    expect(matchesCommercialCategory({ type: "CAR", bodyType: "SUV" }, pickup)).toBe(false);
  });

  it("keeps car pickups off other truck pages", () => {
    expect(matchesCommercialCategory({ type: "CAR", bodyType: "Pickup" }, COMMERCIAL_CATEGORIES.tipper)).toBe(false);
  });
});
