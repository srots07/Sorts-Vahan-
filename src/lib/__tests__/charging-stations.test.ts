import { describe, expect, it } from "vitest";
import { parseOverpassStations } from "../charging-stations";

describe("OpenStreetMap charging stations", () => {
  it("normalizes station tags and sorts by distance", () => {
    const stations = parseOverpassStations({
      elements: [
        {
          type: "way",
          id: 2,
          center: { lat: 15.1, lon: 77.7 },
          tags: { name: "Far charger", "socket:type2": "2", operator: "Example" },
        },
        {
          type: "node",
          id: 1,
          lat: 15.02,
          lon: 77.67,
          tags: { name: "Near charger", "socket:ccs": "1", maxpower: "50 kW" },
        },
      ],
    }, { latitude: 15.02, longitude: 77.67 });

    expect(stations.map((station) => station.name)).toEqual(["Near charger", "Far charger"]);
    expect(stations[0]).toMatchObject({
      operator: null,
      connectors: ["CCS"],
      power: "50 kW",
      distanceKm: 0,
    });
    expect(stations[1].mapUrl).toContain("/way/2");
  });

  it("rejects malformed provider responses", () => {
    expect(() => parseOverpassStations({}, { latitude: 15, longitude: 77 })).toThrow("Unexpected OpenStreetMap response.");
  });
});
