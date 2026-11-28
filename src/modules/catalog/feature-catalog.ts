import { prisma } from "@/lib/prisma";
import type { FeatureValueType } from "@prisma/client";

export interface FeatureDef {
  key: string;
  label: string;
  group: string;
  type: FeatureValueType;
  unit?: string;
  options?: string[];
  appliesTo: "CAR" | "BIKE" | "BOTH";
  isKey?: boolean;
  order: number;
}

export const MASTER_FEATURE_CATALOG: FeatureDef[] = [
  // Safety
  { key: "airbagsCount", label: "Number of Airbags", group: "Safety", type: "NUMBER", appliesTo: "CAR", isKey: true, order: 1 },
  { key: "abs", label: "Anti-Lock Braking System (ABS)", group: "Safety", type: "BOOLEAN", appliesTo: "BOTH", isKey: true, order: 2 },
  { key: "ebd", label: "Electronic Brakeforce Distribution (EBD)", group: "Safety", type: "BOOLEAN", appliesTo: "CAR", order: 3 },
  { key: "esc", label: "Electronic Stability Control (ESC)", group: "Safety", type: "BOOLEAN", appliesTo: "CAR", isKey: true, order: 4 },
  { key: "tractionControl", label: "Traction Control", group: "Safety", type: "BOOLEAN", appliesTo: "BOTH", order: 5 },
  { key: "hillHold", label: "Hill-Hold Assist", group: "Safety", type: "BOOLEAN", appliesTo: "CAR", order: 6 },
  { key: "isofix", label: "ISOFIX Child Seat Anchors", group: "Safety", type: "BOOLEAN", appliesTo: "CAR", order: 7 },
  // Driver Aids
  { key: "adasLevel", label: "ADAS Suite", group: "Driver Aids", type: "ENUM", options: ["None", "Level 1", "Level 2"], appliesTo: "CAR", isKey: true, order: 10 },
  { key: "camera360", label: "360-Degree Camera", group: "Driver Aids", type: "BOOLEAN", appliesTo: "CAR", isKey: true, order: 11 },
  { key: "reverseCamera", label: "Reverse Parking Camera", group: "Driver Aids", type: "BOOLEAN", appliesTo: "CAR", order: 12 },
  { key: "rearSensors", label: "Rear Parking Sensors", group: "Driver Aids", type: "BOOLEAN", appliesTo: "CAR", order: 13 },
  { key: "cruiseControl", label: "Cruise Control", group: "Driver Aids", type: "BOOLEAN", appliesTo: "BOTH", isKey: true, order: 14 },
  // Comfort & Convenience
  { key: "sunroof", label: "Sunroof", group: "Comfort & Convenience", type: "ENUM", options: ["None", "Single Pane", "Panoramic"], appliesTo: "CAR", isKey: true, order: 20 },
  { key: "ventilatedSeats", label: "Ventilated Front Seats", group: "Comfort & Convenience", type: "BOOLEAN", appliesTo: "CAR", isKey: true, order: 21 },
  { key: "rearAcVents", label: "Rear AC Vents", group: "Comfort & Convenience", type: "BOOLEAN", appliesTo: "CAR", order: 22 },
  { key: "keylessEntry", label: "Keyless Entry & Push Start", group: "Comfort & Convenience", type: "BOOLEAN", appliesTo: "BOTH", order: 23 },
  { key: "ridingModes", label: "Riding Modes", group: "Comfort & Convenience", type: "BOOLEAN", appliesTo: "BIKE", isKey: true, order: 24 },
  { key: "quickshifter", label: "Bi-Directional Quickshifter", group: "Comfort & Convenience", type: "BOOLEAN", appliesTo: "BIKE", isKey: true, order: 25 },
  { key: "slipperClutch", label: "Assist & Slipper Clutch", group: "Comfort & Convenience", type: "BOOLEAN", appliesTo: "BIKE", order: 26 },
  // Infotainment & Connectivity
  { key: "touchscreenInch", label: "Touchscreen Size", group: "Infotainment & Connectivity", type: "NUMBER", unit: "inch", appliesTo: "CAR", isKey: true, order: 30 },
  { key: "wirelessAndroidAuto", label: "Wireless Android Auto", group: "Infotainment & Connectivity", type: "BOOLEAN", appliesTo: "CAR", order: 31 },
  { key: "wirelessCarPlay", label: "Wireless Apple CarPlay", group: "Infotainment & Connectivity", type: "BOOLEAN", appliesTo: "CAR", order: 32 },
  { key: "wirelessCharger", label: "Wireless Phone Charger", group: "Infotainment & Connectivity", type: "BOOLEAN", appliesTo: "CAR", order: 33 },
  { key: "hud", label: "Head-Up Display (HUD)", group: "Infotainment & Connectivity", type: "BOOLEAN", appliesTo: "CAR", order: 34 },
  { key: "speakers", label: "Speaker Count", group: "Infotainment & Connectivity", type: "NUMBER", appliesTo: "CAR", order: 35 },
  { key: "bluetoothConnectivity", label: "Bluetooth / App Connectivity", group: "Infotainment & Connectivity", type: "BOOLEAN", appliesTo: "BOTH", order: 36 },
  { key: "usbCharging", label: "USB Charging Port", group: "Infotainment & Connectivity", type: "BOOLEAN", appliesTo: "BOTH", order: 37 },
  // Instrument Cluster & Lighting
  { key: "tftDisplay", label: "Digital / TFT Instrument Cluster", group: "Instrument Cluster", type: "BOOLEAN", appliesTo: "BOTH", isKey: true, order: 40 },
  { key: "navigation", label: "Turn-by-Turn Navigation", group: "Instrument Cluster", type: "BOOLEAN", appliesTo: "BOTH", order: 41 },
  { key: "ledHeadlamps", label: "LED Headlamps & DRLs", group: "Lighting", type: "BOOLEAN", appliesTo: "BOTH", isKey: true, order: 50 },
  // Exterior & Interior
  { key: "alloyWheels", label: "Alloy Wheels", group: "Exterior", type: "BOOLEAN", appliesTo: "BOTH", order: 60 },
  { key: "ambientLighting", label: "Ambient Interior Lighting", group: "Interior", type: "BOOLEAN", appliesTo: "CAR", order: 70 },
  { key: "seatUpholstery", label: "Seat Upholstery", group: "Seats", type: "ENUM", options: ["Fabric", "Leatherette", "Perforated Leather"], appliesTo: "CAR", order: 80 },
  { key: "warrantyYears", label: "Standard Warranty", group: "Warranty", type: "NUMBER", unit: "years", appliesTo: "BOTH", order: 90 },
];

export async function ensureFeatureCatalog() {
  const count = await prisma.featureCatalog.count();
  if (count >= MASTER_FEATURE_CATALOG.length) {
    return prisma.featureCatalog.findMany({ orderBy: [{ group: "asc" }, { order: "asc" }] });
  }
  for (const f of MASTER_FEATURE_CATALOG) {
    await prisma.featureCatalog.upsert({
      where: { key: f.key },
      update: {
        label: f.label,
        group: f.group,
        type: f.type,
        unit: f.unit ?? null,
        options: f.options ?? [],
        appliesTo: f.appliesTo,
        isKey: f.isKey ?? false,
        order: f.order,
      },
      create: {
        key: f.key,
        label: f.label,
        group: f.group,
        type: f.type,
        unit: f.unit ?? null,
        options: f.options ?? [],
        appliesTo: f.appliesTo,
        isKey: f.isKey ?? false,
        order: f.order,
      },
    });
  }
  return prisma.featureCatalog.findMany({ orderBy: [{ group: "asc" }, { order: "asc" }] });
}

