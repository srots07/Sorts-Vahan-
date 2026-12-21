import { z } from "zod";
import { httpUrl, imageRef } from "@/lib/validation";

const emptyToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
/** Optional external link (brochure, NCAP report): http(s) only, "" means none. */
const optionalHttpUrl = z.preprocess(emptyToNull, httpUrl.nullable().optional());

export const PowertrainSchema = z.object({
  id: z.string().optional(),
  fuel: z.enum(["PETROL", "DIESEL", "CNG", "ELECTRIC", "HYBRID", "LPG"]),
  engineName: z.string().min(1, "Engine name is required"),
  engineCc: z.number().int().min(0).max(8000).nullable().optional(),
  cylinders: z.number().int().min(0).max(16).nullable().optional(),
  powerBhp: z.number().min(0).max(2000).nullable().optional(),
  powerRpm: z.number().int().min(0).max(20000).nullable().optional(),
  torqueNm: z.number().min(0).max(2500).nullable().optional(),
  torqueRpm: z.number().int().min(0).max(20000).nullable().optional(),
  emissionNorm: z.string().nullable().optional(),
  turbo: z.boolean().default(false),
  idleStartStop: z.boolean().default(false),
  batteryKwh: z.number().min(0).max(300).nullable().optional(),
  motorKw: z.number().min(0).max(1500).nullable().optional(),
  rangeKmClaimed: z.number().int().min(0).max(1500).nullable().optional(),
  chargeAcHours: z.number().min(0).max(48).nullable().optional(),
  chargeDcMins: z.number().int().min(0).max(600).nullable().optional(),
  chargerType: z.string().nullable().optional(),
  cngTankLitresWaterEq: z.number().min(0).max(200).nullable().optional(),
  petrolTankLitres: z.number().min(0).max(200).nullable().optional(),
  transmissions: z
    .array(
      z.object({
        id: z.string().optional(),
        type: z.enum(["MANUAL", "AMT", "AT_TC", "CVT", "DCT", "IMT", "AUTOMATIC_EV"]),
        gears: z.number().int().min(1).max(10).nullable().optional(),
        paddleShifters: z.boolean().default(false),
        araiMileage: z.number().min(0).max(200).nullable().optional(),
        realWorldMileage: z.number().min(0).max(200).nullable().optional(),
        zeroTo60: z.number().min(0).max(60).nullable().optional(),
        zeroTo100: z.number().min(0).max(60).nullable().optional(),
        topSpeed: z.number().int().min(0).max(450).nullable().optional(),
      })
    )
    .min(1, "Each powertrain needs at least one transmission"),
});

export const VariantWizardSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, "Variant name required"),
  code: z.string().nullable().optional(),
  trimRank: z.number().int().min(1).default(1),
  fuel: z.string().min(1),
  transmission: z.string().min(1),
  powertrainIdx: z.number().int().min(0).default(0),
  transmissionIdx: z.number().int().min(0).default(0),
  drivetrain: z.string().nullable().optional(),
  availability: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  exShowroomPrice: z.number().int().positive("Ex-showroom price must be positive"),
  isBase: z.boolean().default(false),
  isTop: z.boolean().default(false),
  status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED"]).default("PUBLISHED"),
  features: z.record(z.string(), z.unknown()).default({}),
  featureValues: z
    .array(
      z.object({
        featureKey: z.string(),
        value: z.string().nullable().optional(),
        availability: z.enum(["AVAILABLE", "NOT_AVAILABLE", "NOT_APPLICABLE", "NOT_VERIFIED"]).default("AVAILABLE"),
      })
    )
    .default([]),
});

export const DimensionsSchema = z.object({
  lengthMm: z.number().int().positive().nullable().optional(),
  widthMm: z.number().int().positive().nullable().optional(),
  heightMm: z.number().int().positive().nullable().optional(),
  wheelbaseMm: z.number().int().positive().nullable().optional(),
  groundClearanceMm: z.number().int().positive().nullable().optional(),
  kerbWeightKg: z.number().int().positive().nullable().optional(),
  bootLitres: z.number().int().min(0).nullable().optional(),
  turningRadiusM: z.number().min(0).nullable().optional(),
  fuelTankLitres: z.number().min(0).nullable().optional(),
  seatHeightMm: z.number().int().positive().nullable().optional(),
  doors: z.number().int().min(2).max(6).nullable().optional(),
});

export const ChassisSchema = z.object({
  frontSuspension: z.string().nullable().optional(),
  rearSuspension: z.string().nullable().optional(),
  frontBrake: z.string().nullable().optional(),
  rearBrake: z.string().nullable().optional(),
  steeringType: z.string().nullable().optional(),
  absType: z.enum(["NONE", "SINGLE", "DUAL"]).default("DUAL"),
  tyreSizeFront: z.string().nullable().optional(),
  tyreSizeRear: z.string().nullable().optional(),
  wheelType: z.enum(["ALLOY", "STEEL", "SPOKE"]).default("ALLOY"),
  wheelSizeInch: z.number().min(8).max(26).nullable().optional(),
});

export const FullVehicleWizardSchema = z
  .object({
    id: z.string().optional(),
    type: z.enum(["CAR", "BIKE", "TRUCK", "AUTO", "BUS"]),
    brandId: z.string().min(1, "Brand is required"),
    name: z.string().min(1, "Model name is required"),
    slug: z.string().min(1, "Slug is required"),
    bodyType: z.string().min(1, "Body type is required"),
    segment: z.string().min(1, "Segment is required"),
    status: z.enum(["DRAFT", "RUMOURED", "UPCOMING", "LAUNCHED", "DISCONTINUED", "ARCHIVED"]).default("LAUNCHED"),
    modelYear: z.number().int().min(1990).max(2035).nullable().optional(),
    generation: z.string().nullable().optional(),
    launchDate: z.string().nullable().optional(),
    expectedPriceMin: z.number().int().nullable().optional(),
    expectedPriceMax: z.number().int().nullable().optional(),
    showroomChannel: z.string().nullable().optional(),
    seating: z.number().int().min(1).max(12).nullable().optional(),
    summary: z.string().min(10, "Summary must be at least 10 characters").max(300, "Summary must be <= 300 characters"),
    description: z.string().nullable().optional(),
    heroFeatured: z.boolean().default(false),
    dataSource: z.string().nullable().optional(),
    powertrains: z.array(PowertrainSchema).min(1, "At least one powertrain is required"),
    variants: z.array(VariantWizardSchema).min(1, "At least one variant is required"),
    dimensions: DimensionsSchema.default({}),
    chassis: ChassisSchema.default({ absType: "DUAL", wheelType: "ALLOY" }),
    safetyRating: z
      .object({
        agency: z.enum(["BHARAT_NCAP", "GLOBAL_NCAP", "ASEAN_NCAP", "NONE"]).default("NONE"),
        adultStars: z.number().min(0).max(5).nullable().optional(),
        childStars: z.number().min(0).max(5).nullable().optional(),
        testedYear: z.number().int().min(2000).max(2030).nullable().optional(),
        reportUrl: optionalHttpUrl,
      })
      .default({ agency: "NONE" }),
    colours: z
      .array(
        z.object({
          name: z.string().min(1),
          hex: z.string().min(4),
          hex2: z.string().nullable().optional(),
          imageUrl: z.preprocess(emptyToNull, imageRef.nullable().optional()),
          priceDelta: z.number().int().default(0),
        })
      )
      .default([]),
    media: z
      .array(
        z.object({
          kind: z.enum(["OVERVIEW", "EXTERIOR", "INTERIOR", "INFOTAINMENT", "DASHBOARD", "SEATS", "BOOT", "ENGINE", "WHEELS", "SPY", "VIDEO", "SPIN_360"]),
          url: imageRef,
          alt: z.string().min(1, "Alt text is required"),
          order: z.number().int().default(0),
          /** Name of one of this model's colours: the photo then shows when that swatch is picked. */
          colourName: z.string().nullable().optional(),
        })
      )
      .default([]),
    pros: z.array(z.string()).default([]),
    cons: z.array(z.string()).default([]),
    verdict: z.string().nullable().optional(),
    expertScore: z.number().min(0).max(10).nullable().optional(),
    expertScores: z.record(z.string(), z.number()).default({}),
    faqs: z
      .array(
        z.object({
          question: z.string().min(4),
          answer: z.string().min(4),
        })
      )
      .default([]),
    brochureUrl: optionalHttpUrl,
    seoTitle: z.string().nullable().optional(),
    seoDesc: z.string().nullable().optional(),
    seoKeywords: z.array(z.string()).default([]),
  })
  .superRefine((data, ctx) => {
    // Only enforce strict range checks when publishing as LAUNCHED
    if (data.status === "LAUNCHED") {
      const d = data.dimensions;
      if (d.groundClearanceMm != null) {
        if (data.type === "CAR" && (d.groundClearanceMm < 100 || d.groundClearanceMm > 350)) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Car ground clearance must be between 100 and 350 mm", path: ["dimensions", "groundClearanceMm"] });
        }
        if (data.type === "BIKE" && (d.groundClearanceMm < 120 || d.groundClearanceMm > 300)) {
          ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Bike ground clearance must be between 120 and 300 mm", path: ["dimensions", "groundClearanceMm"] });
        }
      }
      if (d.heightMm != null && d.groundClearanceMm != null && d.heightMm <= d.groundClearanceMm) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Height must be greater than ground clearance", path: ["dimensions", "heightMm"] });
      }
      if (data.type === "CAR" && d.lengthMm != null && (d.lengthMm < 2500 || d.lengthMm > 5500)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Car length must be between 2500 and 5500 mm", path: ["dimensions", "lengthMm"] });
      }
    }
  });

export type FullVehicleWizardInput = z.infer<typeof FullVehicleWizardSchema>;

