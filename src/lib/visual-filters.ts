import type { Locale } from "./i18n";

export type VisualBodyMeta = {
  /** Short plain-English (or Hindi) buyer hint so first-time shoppers understand what the body style means. */
  hint: string;
  /** Optional real cutout image from /public/brand/vehicle-types/ when available. */
  image?: string;
};

export function getBodyVisualMeta(bodyType: string, locale: Locale = "en"): VisualBodyMeta {
  const hi = locale === "hi";
  const b = bodyType.trim().toLowerCase();
  if (b.includes("compact suv")) return { hint: hi ? "शहर के लिए ऊँचाई · 5 सीट" : "Easy city height · 5 seats", image: "/brand/vehicle-types/cars.png" };
  if (b.includes("suv")) return { hint: hi ? "ज्यादा ग्राउंड क्लीयरेंस · 5–7 सीट" : "High clearance · 5–7 seats", image: "/brand/vehicle-types/cars.png" };
  if (b.includes("hatch")) return { hint: hi ? "आसान पार्किंग · रोज़ाना उपयोग" : "Compact parking · daily run", image: "/brand/vehicle-types/cars.png" };
  if (b.includes("sedan")) return { hint: hi ? "बड़ा बूट स्पेस · हाईवे आराम" : "Long boot · highway comfort", image: "/brand/vehicle-types/cars.png" };
  if (b.includes("muv") || b.includes("mpv")) return { hint: hi ? "7–9 सीट · बड़े परिवार के लिए" : "7–9 seats · big family space", image: "/brand/vehicle-types/cars.png" };

  if (b.includes("scooter")) return { hint: hi ? "बिना गियर · आसान शहर की सवारी" : "Gearless · easy city ride", image: "/brand/vehicle-types/bikes.png" };
  if (b.includes("commuter")) return { hint: hi ? "ज्यादा माइलेज · रोज़ ऑफिस" : "Max mileage · daily office", image: "/brand/vehicle-types/bikes.png" };
  if (b.includes("cruiser")) return { hint: hi ? "आरामदायक हाईवे टूरिंग" : "Relaxed highway touring", image: "/brand/vehicle-types/bikes.png" };
  if (b.includes("sports") || b.includes("street") || b.includes("naked")) return { hint: hi ? "तेज़ पिकअप · शानदार कंट्रोल" : "Quick pickup · sharp handling", image: "/brand/vehicle-types/bikes.png" };
  if (b.includes("adventure")) return { hint: hi ? "खराब सड़कें · लंबी यात्रा" : "Rough roads · long travel", image: "/brand/vehicle-types/bikes.png" };

  if (b.includes("pickup")) return { hint: hi ? "1–2 टन क्षेत्रीय और मंडी लोड" : "1T–2T regional & mandi loads", image: "/brand/vehicle-types/pickup.png" };
  if (b.includes("mini truck") || b.includes("scv")) return { hint: hi ? "संकीर्ण गलियां · लास्ट-माइल डिलीवरी" : "Narrow lanes · last-mile delivery", image: "/brand/vehicle-types/mini-truck.png" };
  if (b.includes("tipper")) return { hint: hi ? "रेत, पत्थर और खनन डंप" : "Sand, stone & mining dump", image: "/brand/vehicle-types/tipper.png" };
  if (b.includes("trailer")) return { hint: hi ? "भारी कंटेनर और लॉन्ग-हॉल" : "Heavy container & long-haul", image: "/brand/vehicle-types/trailer.png" };
  if (b.includes("icv") || b.includes("medium")) return { hint: hi ? "5–16 टन इंटर-सिटी माल ढुलाई" : "5T–16T inter-city cargo", image: "/brand/vehicle-types/trucks.png" };
  if (b.includes("hcv") || b.includes("heavy") || b.includes("truck") || b.includes("lcv")) {
    return { hint: hi ? "कमर्शियल माल ढुलाई" : "Commercial cargo haulage", image: "/brand/vehicle-types/trucks.png" };
  }

  if (b.includes("goods") || b.includes("3 wheeler")) return { hint: hi ? "750 किग्रा तक स्थानीय लोड" : "Up to 750 kg local cargo", image: "/brand/vehicle-types/auto-goods.png" };
  if (b.includes("ev auto") || b.includes("e rickshaw")) return { hint: hi ? "ज़ीरो ईंधन खर्च · बैटरी 3-व्हीलर" : "Zero fuel cost · battery 3W", image: "/brand/vehicle-types/ev-auto-rickshaw.png" };
  if (b.includes("auto") || b.includes("rickshaw")) return { hint: hi ? "सिटी यात्री परमिट · CNG/LPG" : "City passenger permit · CNG/LPG", image: "/brand/vehicle-types/auto-rickshaw.png" };

  return { hint: hi ? "हर तरह के उपयोग के लिए" : "Everyday versatility" };
}

export type FuelVisualMeta = {
  short: string;
  hint: string;
  accentClass: string;
};

export function getFuelVisualMeta(fuel: string, locale: Locale = "en"): FuelVisualMeta {
  const hi = locale === "hi";
  const f = fuel.trim().toLowerCase();
  if (f.includes("electric")) {
    return { short: "EV", hint: hi ? "सबसे कम ₹/किमी · घर चार्जिंग" : "Lowest ₹/km · home charging", accentClass: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30" };
  }
  if (f.includes("cng")) {
    return { short: "CNG", hint: hi ? "ज़्यादा माइलेज · कमर्शियल बचत" : "High mileage · commercial saving", accentClass: "bg-lime-500/15 text-lime-600 dark:text-lime-400 border-lime-500/30" };
  }
  if (f.includes("diesel")) {
    return { short: "DSL", hint: hi ? "ज़्यादा टॉर्क · भारी लोड और हाईवे" : "High torque · heavy & highway", accentClass: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30" };
  }
  if (f.includes("hybrid")) {
    return { short: "HYB", hint: hi ? "पेट्रोल + बैटरी शहर माइलेज" : "Petrol + battery city mileage", accentClass: "bg-cyan/15 text-cyan border-cyan/30" };
  }
  return { short: "PET", hint: hi ? "स्मूथ ड्राइव · कम शुरुआती कीमत" : "Smooth & low upfront price", accentClass: "bg-cobalt/15 text-cobalt border-cobalt/30" };
}
