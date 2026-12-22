import type { Locale } from "./i18n";

export type VisualBodyMeta = {
  /** Short plain-English (or Hindi) buyer hint so first-time shoppers understand what the body style means. */
  hint: string;
  /** Optional real cutout image from /public/brand when available. */
  image?: string;
};

/** Bump when replacing listing Body Type art under public/brand/body-types/. */
const BODY_V = "20261221a";

function vehicleTypeImage(file: string): string {
  return `/brand/vehicle-types/${file}`;
}

/** Commercial Body Type filter art — separate from HomeHero vehicle-type tiles. */
function bodyTypeImage(file: string): string {
  return `/brand/body-types/${file}?v=${BODY_V}`;
}

export function getBodyVisualMeta(
  bodyType: string,
  locale: Locale = "en",
  vehicleType?: "CAR" | "BIKE" | "TRUCK" | "AUTO" | "BUS" | string | null,
): VisualBodyMeta {
  const hi = locale === "hi";
  const b = bodyType.trim().toLowerCase();
  const isCar = vehicleType === "CAR";
  if (vehicleType === "BUS" || /\bbus\b/.test(b)) {
    if (b.includes("chassis")) {
      return {
        hint: hi ? "कस्टम बॉडी के लिए चेसिस" : "Bare chassis for custom body",
        image: bodyTypeImage("bus-chassis.png"),
      };
    }
    if (b.includes("city")) {
      return {
        hint: hi ? "लो-फ्लोर · शहरी परिवहन" : "Low-floor urban transit",
        image: bodyTypeImage("city-bus.png"),
      };
    }
    if (b.includes("coach") || b.includes("intercity") || b.includes("sleeper") || b.includes("tourist")) {
      return {
        hint: hi ? "लंबी दूरी · हाईवे आराम" : "Long-haul highway comfort",
        image: bodyTypeImage("coach.png"),
      };
    }
    if (b.includes("school")) {
      return {
        hint: hi ? "सुरक्षित छात्र परिवहन" : "Safe student transport",
        image: bodyTypeImage("school-bus.png"),
      };
    }
    if (b.includes("staff") || b.includes("mini")) {
      return {
        hint: hi ? "ऑफिस और कॉर्पोरेट शटल" : "Office & corporate shuttle",
        image: bodyTypeImage("staff-bus.png"),
      };
    }
    return {
      hint: hi ? "यात्री बस और कोच" : "Passenger buses & coaches",
      image: `${vehicleTypeImage("bus.png")}?v=2`,
    };
  }
  if (b.includes("compact suv") || b.includes("micro suv")) return { hint: hi ? "शहर के लिए ऊँचाई · 5 सीट" : "Easy city height · 5 seats", image: vehicleTypeImage("cars.png") };
  // SUV Coupe before plain SUV so it does not inherit the 5–7 seat SUV hint.
  if (b.includes("suv coupe") || (b.includes("coupe") && b.includes("suv"))) {
    return { hint: hi ? "स्पोर्टी एसयूवी · स्लोपिंग रूफ" : "Sporty SUV stance · sloping roof", image: vehicleTypeImage("cars.png") };
  }
  if (b.includes("suv")) return { hint: hi ? "ज्यादा ग्राउंड क्लीयरेंस · 5–7 सीट" : "High clearance · 5–7 seats", image: vehicleTypeImage("cars.png") };
  if (b.includes("hatch")) return { hint: hi ? "आसान पार्किंग · रोज़ाना उपयोग" : "Compact parking · daily run", image: vehicleTypeImage("cars.png") };
  if (b.includes("compact sedan")) return { hint: hi ? "किफ़ायती सेडान · आसान शहर ड्राइव" : "Sub-4m boot · easy city drive", image: vehicleTypeImage("cars.png") };
  if (b.includes("sedan")) return { hint: hi ? "बड़ा बूट स्पेस · हाईवे आराम" : "Long boot · highway comfort", image: vehicleTypeImage("cars.png") };
  if (b.includes("muv") || b.includes("mpv")) return { hint: hi ? "7–9 सीट · बड़े परिवार के लिए" : "7–9 seats · big family space", image: vehicleTypeImage("cars.png") };
  if (b.includes("minivan") || b === "van") return { hint: hi ? "स्लाइडिंग डोर · बड़ी केबिन स्पेस" : "Sliding doors · max cabin space", image: vehicleTypeImage("cars.png") };
  if (b.includes("convertible")) return { hint: hi ? "ओपन-टॉप रूफ · स्पोर्टी ड्राइव" : "Open-top roof · lifestyle drive", image: vehicleTypeImage("cars.png") };
  if (b.includes("coupe")) return { hint: hi ? "स्पोर्टी टू-डोर · स्लोपिंग रूफ" : "Sporty silhouette · sleek roofline", image: vehicleTypeImage("cars.png") };
  if (b.includes("station wagon") || b.includes("shooting brake")) return { hint: hi ? "लंबे टूरिंग बूट के साथ एस्टेट" : "Extended roof · touring cargo", image: vehicleTypeImage("cars.png") };
  // Car "Pickup" shares the label with commercial pickups — use vehicle type when known.
  if (isCar && (b === "pickup" || b === "pick-up" || b.includes("pickup"))) {
    return { hint: hi ? "ओपन बेड · लाइफ़स्टाइल यूटिलिटी" : "Open bed · lifestyle utility", image: vehicleTypeImage("cars.png") };
  }

  if (b === "superbike") return { hint: hi ? "1000cc+ ट्रैक-लेवल स्पीड" : "Liter-class track performance", image: vehicleTypeImage("bikes.png") };
  if (b === "maxi scooter") return { hint: hi ? "बड़ा और आरामदायक हाईवे स्कूटर" : "Large · highway-capable scooter", image: vehicleTypeImage("bikes.png") };
  if (b === "sport scooter") return { hint: hi ? "स्पोर्टी स्टाइल · तेज़ पिकअप" : "Sporty styling · brisk pickup", image: vehicleTypeImage("bikes.png") };
  if (b === "retro scooter") return { hint: hi ? "क्लासिक विंटेज स्कूटर लुक" : "Classic vintage scooter look", image: vehicleTypeImage("bikes.png") };
  if (b === "electric scooter") return { hint: hi ? "बिना पेट्रोल · साइलेंट EV स्कूटर" : "Zero petrol · silent EV scooter", image: vehicleTypeImage("bikes.png") };
  if (b === "electric motorcycle") return { hint: hi ? "इलेक्ट्रिक परफॉर्मेंस बाइक" : "Zero-emission EV motorcycle", image: vehicleTypeImage("bikes.png") };
  if (b.includes("scooter")) return { hint: hi ? "बिना गियर · आसान शहर की सवारी" : "Gearless · easy city ride", image: vehicleTypeImage("bikes.png") };
  if (b.includes("moped")) return { hint: hi ? "हल्का · कम खर्च रोज़ाना उपयोग" : "Lightweight · ultra-low running cost", image: vehicleTypeImage("bikes.png") };
  if (b.includes("underbone")) return { hint: hi ? "स्टेप-थ्रू फ्रेम · फुर्तीली सवारी" : "Step-through · agile urban ride", image: vehicleTypeImage("bikes.png") };
  if (b.includes("mini bike")) return { hint: hi ? "कॉम्पैक्ट और हल्की फन बाइक" : "Compact & nimble fun bike", image: vehicleTypeImage("bikes.png") };
  if (b.includes("commuter")) return { hint: hi ? "ज्यादा माइलेज · रोज़ ऑफिस" : "Max mileage · daily office", image: vehicleTypeImage("bikes.png") };
  if (b.includes("roadster") || b.includes("standard")) return { hint: hi ? "क्लासिक और बहुमुखी सवारी" : "Classic upright versatility", image: vehicleTypeImage("bikes.png") };
  if (b.includes("cafe racer")) return { hint: hi ? "रेट्रो रेसर स्टाइल · लो हैंडलबार" : "Retro café styling · sporty stance", image: vehicleTypeImage("bikes.png") };
  if (b.includes("scrambler")) return { hint: hi ? "रेट्रो लुक · हल्की ऑफ-रोडिंग" : "Retro style · light off-road", image: vehicleTypeImage("bikes.png") };
  if (b.includes("bobber")) return { hint: hi ? "सिंगल-सीट लो-स्लंग कस्टम" : "Low-slung solo custom stance", image: vehicleTypeImage("bikes.png") };
  if (b.includes("chopper")) return { hint: hi ? "लंबा फ्रंट फोर्क · कस्टम क्रूज़र" : "Extended fork · custom cruiser", image: vehicleTypeImage("bikes.png") };
  if (b.includes("flat tracker")) return { hint: hi ? "डर्ट ट्रैक प्रेरित फुर्तीली बाइक" : "Dirt-track inspired agility", image: vehicleTypeImage("bikes.png") };
  if (b.includes("cruiser")) return { hint: hi ? "आरामदायक हाईवे टूरिंग" : "Relaxed highway touring", image: vehicleTypeImage("bikes.png") };
  if (b.includes("tourer")) return { hint: hi ? "लंबी दूरी · लगेज और आराम" : "Long-distance touring comfort", image: vehicleTypeImage("bikes.png") };
  if (b.includes("dual sport")) return { hint: hi ? "सड़क और ऑफ-रोड दोनों के लिए" : "Street-legal trail & road", image: vehicleTypeImage("bikes.png") };
  if (b.includes("enduro")) return { hint: hi ? "कठिन ट्रेल और एंड्यूरेंस राइड" : "Rugged trail & endurance", image: vehicleTypeImage("bikes.png") };
  if (b.includes("motocross")) return { hint: hi ? "ऑफ-रोड रेसिंग ट्रैक बाइक" : "Lightweight dirt-track racer", image: vehicleTypeImage("bikes.png") };
  if (b.includes("sports") || b.includes("street") || b.includes("naked")) return { hint: hi ? "तेज़ पिकअप · शानदार कंट्रोल" : "Quick pickup · sharp handling", image: vehicleTypeImage("bikes.png") };
  if (b.includes("adventure")) return { hint: hi ? "खराब सड़कें · लंबी यात्रा" : "Rough roads · long travel", image: vehicleTypeImage("bikes.png") };

  if (b.includes("pickup")) return { hint: hi ? "1–2 टन क्षेत्रीय और मंडी लोड" : "1T–2T regional & mandi loads", image: bodyTypeImage("pickup.png") };
  if (b.includes("mini truck") || b.includes("scv")) return { hint: hi ? "संकीर्ण गलियां · लास्ट-माइल डिलीवरी" : "Narrow lanes · last-mile delivery", image: bodyTypeImage("mini-truck.png") };
  if (b.includes("tipper")) return { hint: hi ? "रेत, पत्थर और खनन डंप" : "Sand, stone & mining dump", image: bodyTypeImage("tipper.png") };
  if (b.includes("trailer")) return { hint: hi ? "भारी कंटेनर और लॉन्ग-हॉल" : "Heavy container & long-haul", image: bodyTypeImage("trailer.png") };
  if (b === "commercial truck" || b.includes("icv") || b.includes("lcv") || b.includes("medium")) {
    return { hint: hi ? "LCV और ICV · 3.5–16 टन माल ढुलाई" : "LCV & ICV · 3.5T–16T cargo", image: bodyTypeImage("trucks.png") };
  }
  if (b.includes("hcv") || b.includes("heavy") || b.includes("truck")) {
    return { hint: hi ? "कमर्शियल माल ढुलाई" : "Commercial cargo haulage", image: bodyTypeImage("trucks.png") };
  }

  if (b.includes("goods") || b.includes("3 wheeler")) return { hint: hi ? "750 किग्रा तक स्थानीय लोड" : "Up to 750 kg local cargo", image: vehicleTypeImage("auto-goods.png") };
  if (b.includes("ev auto") || b.includes("e rickshaw")) return { hint: hi ? "ज़ीरो ईंधन खर्च · बैटरी 3-व्हीलर" : "Zero fuel cost · battery 3W", image: vehicleTypeImage("ev-auto-rickshaw.png") };
  if (b.includes("auto") || b.includes("rickshaw")) return { hint: hi ? "सिटी यात्री परमिट · CNG/LPG" : "City passenger permit · CNG/LPG", image: vehicleTypeImage("auto-rickshaw.png") };

  return { hint: hi ? "हर तरह के उपयोग के लिए" : "Everyday versatility" };
}

/** Styles without their own icon (deleted in the icon clean-up) reuse the closest remaining one. */
export function getBikeStyleIcon(bodyType: string): string | null {
  const b = bodyType.trim().toLowerCase();
  if (b === "sports" || b === "sports bike") return "/brand/bike-styles/sports.png";
  if (b === "superbike") return "/brand/bike-styles/superbike.png";
  if (b === "cruiser") return "/brand/bike-styles/cruiser.png";
  if (b.includes("street") || b.includes("naked")) return "/brand/bike-styles/naked.png";
  if (b === "commuter") return "/brand/bike-styles/commuter.png";
  if (b.includes("roadster") || b === "standard") return "/brand/bike-styles/naked.png";
  if (b === "cafe racer") return "/brand/bike-styles/cafe-racer.png";
  if (b === "scrambler") return "/brand/bike-styles/scrambler.png";
  if (b === "adventure") return "/brand/bike-styles/adventure.png";
  if (b === "dual sport") return "/brand/bike-styles/adventure.png";
  if (b === "enduro") return "/brand/bike-styles/adventure.png";
  if (b === "motocross") return "/brand/bike-styles/adventure.png";
  if (b === "tourer") return "/brand/bike-styles/tourer.png";
  if (b === "bobber") return "/brand/bike-styles/cruiser.png";
  if (b === "chopper") return "/brand/bike-styles/cruiser.png";
  if (b === "flat tracker") return "/brand/bike-styles/scrambler.png";
  if (b === "maxi scooter") return "/brand/bike-styles/maxi-scooter.png";
  if (b === "sport scooter") return "/brand/bike-styles/maxi-scooter.png";
  if (b === "retro scooter" || b === "retro / classic") return "/brand/bike-styles/cafe-racer.png";
  if (b === "electric scooter") return "/brand/bike-styles/scooter.png";
  if (b === "electric motorcycle") return "/brand/bike-styles/sports.png";
  if (b === "scooter") return "/brand/bike-styles/scooter.png";
  if (b === "moped") return "/brand/bike-styles/moped.png";
  if (b === "underbone") return "/brand/bike-styles/moped.png";
  if (b === "cub motorcycle") return "/brand/bike-styles/moped.png";
  if (b === "mini bike") return "/brand/bike-styles/commuter.png";
  if (b === "utility motorcycle") return "/brand/bike-styles/commuter.png";
  return null;
}

export function getCarStyleIcon(bodyType: string): string | null {
  const b = bodyType.trim().toLowerCase();
  if (b.includes("compact suv") || b.includes("micro suv")) return "/brand/car-styles/compact-suv.png";
  if (b === "compact sedan") return "/brand/car-styles/compact-sedan.png";
  if (b.includes("sedan")) return "/brand/car-styles/sedan.png";
  if (b.includes("hatch")) return "/brand/car-styles/hatchback.png";
  if (b.includes("muv") || b.includes("mpv")) return "/brand/car-styles/muv-mpv.png";
  if (b.includes("convertible") || b === "roadster") return "/brand/car-styles/convertible.png";
  if (b.includes("coupe")) return "/brand/car-styles/coupe.png";
  if (b.includes("minivan") || b === "van") return "/brand/car-styles/minivan-van.png";
  if (b.includes("station wagon") || b.includes("shooting brake")) return "/brand/car-styles/station-wagon.png";
  if (b.includes("pickup")) return "/brand/car-styles/pickup.png";
  if (b.includes("suv") || b === "crossover") return "/brand/car-styles/suv.png";
  return null;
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
