import { describe, expect, it } from "vitest";
import { matchesTransmissionFilter, normalizeTransmission } from "@/lib/transmissions";

describe("normalizeTransmission", () => {
  it("maps car gearbox labels into the 9 canonical options", () => {
    expect(normalizeTransmission("5-Speed Manual", "CAR")).toBe("Manual (MT)");
    expect(normalizeTransmission("5-Speed AGS (AMT)", "CAR")).toBe("AMT");
    expect(normalizeTransmission("Automatic", "CAR", "VXi AGS Petrol AMT")).toBe("AMT");
    expect(normalizeTransmission("6-Speed AT", "CAR")).toBe("Automatic (AT)");
    expect(normalizeTransmission("IVT (CVT)", "CAR")).toBe("CVT");
    expect(normalizeTransmission("7-Speed DCT", "CAR")).toBe("DCT");
    expect(normalizeTransmission("7-Speed DSG", "CAR")).toBe("DSG");
    expect(normalizeTransmission("6-Speed iMT", "CAR")).toBe("iMT");
    expect(normalizeTransmission("e-CVT Automatic", "CAR")).toBe("e-CVT");
    expect(normalizeTransmission("Single-Speed", "CAR")).toBe("Single-Speed");
  });

  it("maps bike & scooter gearboxes cleanly", () => {
    expect(normalizeTransmission("5-Speed Manual", "BIKE")).toBe("Manual 5-Speed");
    expect(normalizeTransmission("CVT", "BIKE")).toBe("CVT");
    expect(normalizeTransmission("Single-Speed", "BIKE")).toBe("Single-Speed");
    expect(normalizeTransmission("Manual", "BIKE")).toBe("Manual");
  });
});

describe("matchesTransmissionFilter", () => {
  it("matches exact gearboxes and the All Automatics group", () => {
    expect(matchesTransmissionFilter(["Manual (MT)", "AMT"], "AMT")).toBe(true);
    expect(matchesTransmissionFilter(["Manual (MT)", "AMT"], "DCT")).toBe(false);
    expect(matchesTransmissionFilter(["Manual (MT)", "AMT"], "All Automatics")).toBe(true);
    expect(matchesTransmissionFilter(["Manual (MT)"], "All Automatics")).toBe(false);
    expect(matchesTransmissionFilter(["Single-Speed"], "Single-Speed")).toBe(true);
  });

  it("supports simple Automatic / Manual listing filters", () => {
    expect(matchesTransmissionFilter(["CVT", "Manual (MT)"], "Automatic")).toBe(true);
    expect(matchesTransmissionFilter(["AMT"], "Automatic")).toBe(true);
    expect(matchesTransmissionFilter(["Single-Speed"], "Automatic")).toBe(true);
    expect(matchesTransmissionFilter(["Manual (MT)"], "Automatic")).toBe(false);
    expect(matchesTransmissionFilter(["Manual (MT)"], "Manual")).toBe(true);
    expect(matchesTransmissionFilter(["iMT"], "Manual")).toBe(true);
    expect(matchesTransmissionFilter(["AMT"], "Manual")).toBe(false);
  });
});
