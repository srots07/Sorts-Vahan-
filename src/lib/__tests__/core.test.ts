import { describe, it, expect } from "vitest";
import { calculateOnRoadPrice } from "../onroad";
import { calculateEmi } from "../emi";
import { fuzzyScore } from "../search-fuzzy";
import { formatINR } from "../utils";

describe("On-Road Price Engine", () => {
  const rules = [
    { state: "Maharashtra", type: "CAR" as const, fuel: "ALL", priceFrom: 0, priceTo: 100000000, rtoPct: 11, insurancePct: 4.2, fixedFees: 2500 },
    { state: "Maharashtra", type: "CAR" as const, fuel: "ELECTRIC", priceFrom: 0, priceTo: 100000000, rtoPct: 0, insurancePct: 4.0, fixedFees: 2000 },
    { state: "Karnataka", type: "BIKE" as const, fuel: "ALL", priceFrom: 0, priceTo: 10000000, rtoPct: 12, insurancePct: 5.5, fixedFees: 1200 },
  ];

  it("computes exact breakup with TCS for car > 10L", () => {
    const res = calculateOnRoadPrice(1200000, "CAR", "Petrol", "Maharashtra", rules);
    expect(res.rto).toBe(132000);
    expect(res.insurance).toBe(50400);
    expect(res.tcs).toBe(12000);
    expect(res.otherFees).toBe(2500);
    expect(res.onRoadTotal).toBe(1200000 + 132000 + 50400 + 12000 + 2500);
  });

  it("applies 0% RTO for EVs in Maharashtra", () => {
    const res = calculateOnRoadPrice(1500000, "CAR", "Electric", "Maharashtra", rules);
    expect(res.rto).toBe(0);
    expect(res.tcs).toBe(15000);
  });

  it("computes bike on-road price without TCS", () => {
    const res = calculateOnRoadPrice(200000, "BIKE", "Petrol", "Karnataka", rules);
    expect(res.rto).toBe(24000);
    expect(res.insurance).toBe(11000);
    expect(res.tcs).toBe(0);
    expect(res.onRoadTotal).toBe(236200);
  });
});

describe("EMI Calculator", () => {
  it("calculates monthly EMI and totals", () => {
    const emi = calculateEmi(1000000, 200000, 9, 60);
    expect(emi.principal).toBe(800000);
    expect(emi.monthlyEmi).toBeGreaterThan(16500);
    expect(emi.monthlyEmi).toBeLessThan(16700);
    expect(emi.totalPayable).toBe(emi.monthlyEmi * 60);
  });
});

describe("Fuzzy Search", () => {
  it("matches typos like nexun -> Nexon", () => {
    expect(fuzzyScore("nexun", "Tata Nexon")).toBeGreaterThan(30);
    expect(fuzzyScore("classic", "Royal Enfield Classic 350")).toBeGreaterThan(60);
  });
});

describe("INR Formatting", () => {
  it("formats Lakh and Crore cleanly", () => {
    expect(formatINR(850000, true)).toBe("₹8.50 Lakh");
    expect(formatINR(12500000, true)).toBe("₹1.25 Cr");
  });
});

