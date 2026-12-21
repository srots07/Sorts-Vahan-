import { describe, expect, it } from "vitest";
import { isValidPlate, normalisePlate } from "../plate";

const check = (raw: string) => isValidPlate(normalisePlate(raw));

describe("registration numbers", () => {
  it("accepts state and Bharat series, however they are spaced", () => {
    for (const plate of ["AP39AB1234", "ap 39 ab 1234", "DL-3C-AB-1234", "MH12A0001", "22BH1234AA"]) expect(check(plate)).toBe(true);
  });

  it("rejects unknown states, short numbers and other text", () => {
    for (const plate of ["", "XX39AB1234", "AP39AB123", "AP39AB12345", "HELLO", "AP39AB1234<script>"]) expect(check(plate)).toBe(false);
  });
});
