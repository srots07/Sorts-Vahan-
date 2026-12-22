import type { VehicleType } from "@prisma/client";

export type CommercialCategorySlug =
  | "trucks"
  | "pickup"
  | "mini-trucks"
  | "medium-trucks"
  | "heavy-trucks"
  | "tipper"
  | "trailers"
  | "autos"
  | "passenger"
  | "goods-carrier"
  | "electric"
  | "buses"
  | "school-bus"
  | "staff-bus"
  | "city-bus"
  | "coach"
  | "electric-bus"
  | "chassis";

export interface CommercialCategoryConfig {
  slug: CommercialCategorySlug;
  type: VehicleType;
  label: string;
  titleTemplate: string;
  descriptionTemplate: string;
  href: string;
  /** Canonical bodyType stored in Model.bodyType; empty means all models of `type`. */
  bodyTypes: string[];
  /** GVW filter (kg) for classification sub-routes like medium-trucks / heavy-trucks. */
  gvwRange?: [number, number | null];
  /** Only electric models (used by /new-autos/electric). */
  onlyElectric?: boolean;
  /** Primary 3 spec keys shown on VehicleCard for this category. */
  cardSpecs: Array<"fuel" | "power" | "gvw" | "payload" | "mileage" | "range" | "seating" | "axle" | "gcw" | "battery">;
}

export const COMMERCIAL_CATEGORIES: Record<CommercialCategorySlug, CommercialCategoryConfig> = {
  trucks: {
    slug: "trucks",
    type: "TRUCK",
    label: "Trucks",
    titleTemplate: "Commercial Trucks in {city}",
    descriptionTemplate: "Compare mini trucks, pickups, LCVs, ICVs, tippers, and heavy-duty trucks in {city}.",
    href: "/new-trucks",
    bodyTypes: [],
    cardSpecs: ["fuel", "power", "gvw"],
  },
  pickup: {
    slug: "pickup",
    type: "TRUCK",
    label: "Pickup",
    titleTemplate: "Pickup Trucks in {city}",
    descriptionTemplate: "Explore commercial pickup trucks with payload capacity, cabin options, mileage, specifications and on-road prices in {city}.",
    href: "/new-trucks/pickup",
    bodyTypes: ["Pickup", "Pickup Truck"],
    cardSpecs: ["fuel", "power", "payload"],
  },
  "mini-trucks": {
    slug: "mini-trucks",
    type: "TRUCK",
    label: "Mini Trucks",
    titleTemplate: "Mini Trucks in {city}",
    descriptionTemplate: "Compare last-mile mini trucks and small commercial vehicles with fuel efficiency, payload capacity and on-road prices in {city}.",
    href: "/new-trucks/mini-trucks",
    bodyTypes: ["Mini Truck"],
    cardSpecs: ["fuel", "payload", "mileage"],
  },
  "medium-trucks": {
    slug: "medium-trucks",
    type: "TRUCK",
    label: "Medium Trucks",
    titleTemplate: "Medium Duty Trucks in {city}",
    descriptionTemplate: "Compare LCV and ICV medium-duty commercial trucks with GVW, payload capacity, engine specs and on-road prices in {city}.",
    href: "/new-trucks/medium-trucks",
    bodyTypes: ["Commercial Truck"],
    gvwRange: [5000, 16500],
    cardSpecs: ["fuel", "power", "gvw"],
  },
  "heavy-trucks": {
    slug: "heavy-trucks",
    type: "TRUCK",
    label: "Heavy Trucks",
    titleTemplate: "Heavy Duty Trucks in {city}",
    descriptionTemplate: "Compare 16.5T+ heavy-duty haulage trucks, tippers and tractor-trailers with GVW, engine power and on-road prices in {city}.",
    href: "/new-trucks/heavy-trucks",
    bodyTypes: [],
    gvwRange: [16500, null],
    cardSpecs: ["fuel", "power", "gvw"],
  },
  tipper: {
    slug: "tipper",
    type: "TRUCK",
    label: "Tipper",
    titleTemplate: "Tipper Trucks in {city}",
    descriptionTemplate: "Compare heavy-duty mining and construction tippers with GVW, payload capacity, engine specs and on-road prices in {city}.",
    href: "/new-trucks/tipper",
    bodyTypes: ["Tipper"],
    cardSpecs: ["fuel", "power", "gvw"],
  },
  trailers: {
    slug: "trailers",
    type: "TRUCK",
    label: "Trailers",
    titleTemplate: "Tractor Trailers in {city}",
    descriptionTemplate: "Compare heavy-duty tractor-trailers with GCW, axle configuration, payload capacity, engine specs and on-road prices in {city}.",
    href: "/new-trucks/trailers",
    bodyTypes: ["Trailer"],
    cardSpecs: ["axle", "gcw", "payload"],
  },
  autos: {
    slug: "autos",
    type: "AUTO",
    label: "Auto (3-Wheel)",
    titleTemplate: "Auto Rickshaws & 3-Wheelers in {city}",
    descriptionTemplate: "Compare passenger auto rickshaws, auto goods carriers, and EV 3-wheelers in {city}.",
    href: "/new-autos",
    bodyTypes: [],
    cardSpecs: ["fuel", "mileage", "seating"],
  },
  passenger: {
    slug: "passenger",
    type: "AUTO",
    label: "Auto Rickshaw",
    titleTemplate: "Auto Rickshaws in {city}",
    descriptionTemplate: "Compare CNG, petrol and LPG passenger auto rickshaws with seating capacity, fuel mileage, specs and on-road prices in {city}.",
    href: "/new-autos/passenger",
    bodyTypes: ["Auto Rickshaw"],
    cardSpecs: ["fuel", "mileage", "seating"],
  },
  "goods-carrier": {
    slug: "goods-carrier",
    type: "AUTO",
    label: "Auto Goods Carrier",
    titleTemplate: "Auto Goods Carriers in {city}",
    descriptionTemplate: "Compare 3-wheeler cargo goods carriers with payload capacity, GVW, mileage, dimensions and on-road prices in {city}.",
    href: "/new-autos/goods-carrier",
    bodyTypes: ["Auto Goods Carrier", "3 Wheeler"],
    cardSpecs: ["fuel", "payload", "gvw"],
  },
  electric: {
    slug: "electric",
    type: "AUTO",
    label: "EV Auto Rickshaw",
    titleTemplate: "EV Auto Rickshaws in {city}",
    descriptionTemplate: "Compare electric 3-wheelers with battery capacity, certified range, charging time, payload and on-road prices in {city}.",
    href: "/new-autos/electric",
    bodyTypes: ["EV Auto Rickshaw", "E Rickshaw"],
    onlyElectric: true,
    cardSpecs: ["fuel", "battery", "range"],
  },
  buses: {
    slug: "buses",
    type: "BUS",
    label: "Buses",
    titleTemplate: "Buses in {city}",
    descriptionTemplate: "Compare school, staff, city, intercity and electric buses with seating, engine and prices in {city}.",
    href: "/new-buses",
    bodyTypes: [],
    cardSpecs: ["fuel", "seating", "power"],
  },
  "school-bus": {
    slug: "school-bus",
    type: "BUS",
    label: "School Bus",
    titleTemplate: "School Buses in {city}",
    descriptionTemplate: "Compare school buses with seating capacity, student safety features, engine specifications and on-road prices in {city}.",
    href: "/new-buses/school-bus",
    bodyTypes: ["School Bus"],
    cardSpecs: ["fuel", "seating", "power"],
  },
  "staff-bus": {
    slug: "staff-bus",
    type: "BUS",
    label: "Staff Bus",
    titleTemplate: "Staff Buses in {city}",
    descriptionTemplate: "Compare staff and employee transport buses with seating layouts, passenger comfort, engine specs and on-road prices in {city}.",
    href: "/new-buses/staff-bus",
    bodyTypes: ["Staff Bus", "Mini Bus"],
    cardSpecs: ["fuel", "seating", "power"],
  },
  "city-bus": {
    slug: "city-bus",
    type: "BUS",
    label: "City Bus",
    titleTemplate: "City Buses in {city}",
    descriptionTemplate: "Compare city and stage-carriage passenger buses with seating capacity, engine power, mileage and on-road prices in {city}.",
    href: "/new-buses/city-bus",
    bodyTypes: ["City Bus"],
    cardSpecs: ["fuel", "seating", "power"],
  },
  coach: {
    slug: "coach",
    type: "BUS",
    label: "Intercity Coach",
    titleTemplate: "Intercity Coaches in {city}",
    descriptionTemplate: "Compare intercity and luxury coaches with seating capacity, sleeper options, engine specs and on-road prices in {city}.",
    href: "/new-buses/coach",
    bodyTypes: ["Coach", "Intercity Bus"],
    cardSpecs: ["fuel", "seating", "power"],
  },
  chassis: {
    slug: "chassis",
    type: "BUS",
    label: "Bus Chassis",
    titleTemplate: "Bus Chassis in {city}",
    descriptionTemplate: "Compare bus chassis for custom body building, with engine power, wheelbase, GVW, suspension and on-road prices in {city}.",
    href: "/new-buses/chassis",
    bodyTypes: ["Bus Chassis"],
    cardSpecs: ["fuel", "power", "gvw"],
  },
  "electric-bus": {
    slug: "electric-bus",
    type: "BUS",
    label: "Electric Bus",
    titleTemplate: "Electric Buses in {city}",
    descriptionTemplate: "Compare electric buses with battery capacity, certified range, charging time, seating capacity and on-road prices in {city}.",
    href: "/new-buses/electric-bus",
    bodyTypes: [],
    onlyElectric: true,
    cardSpecs: ["fuel", "battery", "range"],
  },
};

export function matchesCommercialCategory(
  model: { type: string; bodyType: string; gvwKg?: number; fuels?: string[] },
  cat: CommercialCategoryConfig
): boolean {
  // Lifestyle pickups (Hilux, V-Cross, Hi-Lander) are listed as cars; show them on the pickup truck page too.
  const carPickup = cat.slug === "pickup" && model.type === "CAR" && model.bodyType.trim().toLowerCase() === "pickup";
  if (model.type !== cat.type && !carPickup) return false;
  if (cat.onlyElectric && !(model.fuels ?? []).some((f) => f.toLowerCase() === "electric")) {
    return false;
  }
  if (cat.bodyTypes.length > 0) {
    const bt = model.bodyType.toLowerCase();
    const bodyMatch = cat.bodyTypes.some((b) => b.toLowerCase() === bt);
    if (!bodyMatch && !cat.gvwRange) return false;
    if (bodyMatch) return true;
  }
  if (cat.gvwRange) {
    const gvw = model.gvwKg ?? 0;
    const [min, max] = cat.gvwRange;
    if (gvw < min) return false;
    if (max !== null && gvw > max) return false;
  }
  return true;
}

export const CAR_BODY_STYLES = [
  "SUV",
  "Sedan",
  "Hatchback",
  "Compact SUV",
  "Compact Sedan",
  "MUV/MPV",
  "Convertible",
  "Coupe",
  "Minivan/Van",
  "Station Wagon",
  "Pickup",
] as const;

export const BIKE_BODY_STYLES = [
  "Sports",
  "Superbike",
  "Cruiser",
  "Street / Naked",
  "Commuter",
  "Cafe Racer",
  "Scrambler",
  "Adventure",
  "Tourer",
  "Scooter",
  "Maxi Scooter",
  "Moped",
] as const;

/** Normalize body query param aliases (e.g. "Pickup" matches "Pickup" or "Pickup Truck"). */
export function matchesBodyAlias(modelBody: string, filterBody: string, fuels?: string[]): boolean {
  const m = modelBody.trim().toLowerCase();
  const f = filterBody.trim().toLowerCase();
  if (m === f) return true;
  if (f === "pickup" && m === "pickup truck") return true;
  if (f === "muv/mpv" && (m === "mpv" || m === "muv" || m === "muv/mpv")) return true;
  if (f === "minivan/van" && (m === "van" || m === "minivan" || m === "minivan/van")) return true;
  if (f === "station wagon" && (m === "station wagon" || m === "shooting brake" || m === "estate")) return true;
  if (f === "coupe" && (m === "coupe" || m === "suv coupe")) return true;
  if (f === "tipper" && m === "heavy duty tipper") return true;
  // Old truck body names merged into one (keeps saved ?body= links working).
  if (f === "heavy duty tipper" && m === "tipper") return true;
  if (f === "pickup truck" && m === "pickup") return true;
  if (["light commercial (lcv)", "intermediate commercial (icv)", "medium duty truck"].includes(f) && m === "commercial truck") return true;
  if ((f === "3 wheeler" || f === "auto goods carrier") && (m === "3 wheeler" || m === "auto goods carrier")) return true;
  if ((f === "e rickshaw" || f === "ev auto rickshaw") && (m === "e rickshaw" || m === "ev auto rickshaw")) return true;
  if (f === "standard / roadster" && (m === "roadster" || m === "standard")) return true;
  if (f === "street / naked" && (m === "street" || m === "naked" || m === "streetfighter")) return true;
  if (f === "sports" && m === "sports bike") return true;
  const isEv = (fuels ?? []).some((x) => x.toLowerCase().includes("electric"));
  if (f === "electric scooter" && m.includes("scooter") && isEv) return true;
  if (f === "electric motorcycle" && !m.includes("scooter") && isEv) return true;
  return false;
}

