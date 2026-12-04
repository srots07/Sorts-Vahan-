export type VisualBodyMeta = {
  /** Short plain-English buyer hint so first-time shoppers understand what the body style means. */
  hint: string;
  /** Optional real cutout image from /public/brand/vehicle-types/ when available. */
  image?: string;
};

export function getBodyVisualMeta(bodyType: string): VisualBodyMeta {
  const b = bodyType.trim().toLowerCase();
  if (b.includes("compact suv")) return { hint: "Easy city height · 5 seats", image: "/brand/vehicle-types/cars.png" };
  if (b.includes("suv")) return { hint: "High clearance · 5–7 seats", image: "/brand/vehicle-types/cars.png" };
  if (b.includes("hatch")) return { hint: "Compact parking · daily run", image: "/brand/vehicle-types/cars.png" };
  if (b.includes("sedan")) return { hint: "Long boot · highway comfort", image: "/brand/vehicle-types/cars.png" };
  if (b.includes("muv") || b.includes("mpv")) return { hint: "7–9 seats · big family space", image: "/brand/vehicle-types/cars.png" };

  if (b.includes("scooter")) return { hint: "Gearless · easy city ride", image: "/brand/vehicle-types/bikes.png" };
  if (b.includes("commuter")) return { hint: "Max mileage · daily office", image: "/brand/vehicle-types/bikes.png" };
  if (b.includes("cruiser")) return { hint: "Relaxed highway touring", image: "/brand/vehicle-types/bikes.png" };
  if (b.includes("sports") || b.includes("street") || b.includes("naked")) return { hint: "Quick pickup · sharp handling", image: "/brand/vehicle-types/bikes.png" };
  if (b.includes("adventure")) return { hint: "Rough roads · long travel", image: "/brand/vehicle-types/bikes.png" };

  if (b.includes("pickup")) return { hint: "1T–2T regional & mandi loads", image: "/brand/vehicle-types/pickup.png" };
  if (b.includes("mini truck") || b.includes("scv")) return { hint: "Narrow lanes · last-mile delivery", image: "/brand/vehicle-types/mini-truck.png" };
  if (b.includes("tipper")) return { hint: "Sand, stone & mining dump", image: "/brand/vehicle-types/tipper.png" };
  if (b.includes("trailer")) return { hint: "Heavy container & long-haul", image: "/brand/vehicle-types/trailer.png" };
  if (b.includes("icv") || b.includes("medium")) return { hint: "5T–16T inter-city cargo", image: "/brand/vehicle-types/trucks.png" };
  if (b.includes("hcv") || b.includes("heavy") || b.includes("truck") || b.includes("lcv")) {
    return { hint: "Commercial cargo haulage", image: "/brand/vehicle-types/trucks.png" };
  }

  if (b.includes("goods") || b.includes("3 wheeler")) return { hint: "Up to 750 kg local cargo", image: "/brand/vehicle-types/auto-goods.png" };
  if (b.includes("ev auto") || b.includes("e rickshaw")) return { hint: "Zero fuel cost · battery 3W", image: "/brand/vehicle-types/ev-auto-rickshaw.png" };
  if (b.includes("auto") || b.includes("rickshaw")) return { hint: "City passenger permit · CNG/LPG", image: "/brand/vehicle-types/auto-rickshaw.png" };

  return { hint: "Everyday versatility" };
}

export type FuelVisualMeta = {
  short: string;
  hint: string;
  accentClass: string;
};

export function getFuelVisualMeta(fuel: string): FuelVisualMeta {
  const f = fuel.trim().toLowerCase();
  if (f.includes("electric")) {
    return { short: "EV", hint: "Lowest ₹/km · home charging", accentClass: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30" };
  }
  if (f.includes("cng")) {
    return { short: "CNG", hint: "High mileage · commercial saving", accentClass: "bg-lime-500/15 text-lime-600 dark:text-lime-400 border-lime-500/30" };
  }
  if (f.includes("diesel")) {
    return { short: "DSL", hint: "High torque · heavy & highway", accentClass: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30" };
  }
  if (f.includes("hybrid")) {
    return { short: "HYB", hint: "Petrol + battery city mileage", accentClass: "bg-cyan/15 text-cyan border-cyan/30" };
  }
  return { short: "PET", hint: "Smooth & low upfront price", accentClass: "bg-cobalt/15 text-cobalt border-cobalt/30" };
}
