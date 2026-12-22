import { describe, expect, it } from "vitest";
import { searchVehicles } from "../vehicle-search";

const model = (brand: string, name: string, type: "CAR" | "BIKE", bodyType: string, fuels: string[] = ["Petrol"]) => ({
  name,
  type,
  bodyType,
  fuels,
  brand: { name: brand, slug: brand.toLowerCase(), logo: "" },
});

const models = [
  model("Hyundai", "Verna", "CAR", "Sedan"),
  model("Hyundai", "Creta", "CAR", "SUV"),
  model("Mahindra", "XUV 7XO", "CAR", "SUV"),
  model("Royal Enfield", "Classic 350", "BIKE", "Cruiser"),
  model("Ather", "450X", "BIKE", "Scooter", ["Electric"]),
  model("Honda", "Activa", "BIKE", "Scooter"),
];
const names = (q: string) => searchVehicles(q, models).map((r) => r.model.name);

describe("searchVehicles", () => {
  it("requires every word, allowing typos", () => {
    expect(names("hundai creta")).toEqual(["Creta"]);
  });
  it("searches fuel, body type and vehicle type", () => {
    expect(names("electric scooter")).toEqual(["450X"]);
    expect(names("suv")).toEqual(["Creta", "XUV 7XO"]);
    expect(names("hyundai cars")).toEqual(["Verna", "Creta"]);
  });
  it("handles joined names and keeps numbers exact", () => {
    expect(names("classic350")).toEqual(["Classic 350"]);
    expect(names("classic 450")).toEqual([]);
  });
  it("finds a renamed model by its old name", () => {
    for (const q of ["xuv700", "XUV 700", "mahindra xuv-700"]) expect(names(q)).toEqual(["XUV 7XO"]);
  });
  it("returns nothing for an empty query", () => {
    expect(names("  ")).toEqual([]);
  });
});
