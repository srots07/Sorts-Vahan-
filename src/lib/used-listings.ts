import type { VehicleType } from "@prisma/client";
import { prisma } from "./prisma";
import { getActiveBrands, getCatalogModels, getCities } from "./catalog";
import { getCitiesAndCurrent } from "./queries";
import { getSetting } from "./settings";
import { BIKE_BODY_STYLES, CAR_BODY_STYLES } from "./commercial-categories";
import type { UsedListingView, UsedFilterOptions } from "@/components/UsedVehiclesClient";

/** Body types offered even before any listing or catalogue model uses them. */
const BASE_BODY_TYPES: Record<VehicleType, readonly string[]> = {
  CAR: CAR_BODY_STYLES,
  BIKE: BIKE_BODY_STYLES,
  TRUCK: ["Mini Truck", "Pickup Truck", "Commercial Truck", "Tipper", "Trailer", "Tractor Trailer"],
  AUTO: ["Auto Rickshaw", "EV Auto Rickshaw", "E Rickshaw", "Auto Goods Carrier"],
  BUS: ["School Bus", "Staff Bus", "City Bus", "Intercity Bus", "Mini Bus", "Bus Chassis"],
};

/** Case-insensitive de-duplication that keeps the first spelling seen, then sorts. */
function uniqueSorted(values: Iterable<string>): string[] {
  const seen = new Map<string, string>();
  for (const v of values) {
    const t = v?.trim();
    if (t && !seen.has(t.toLowerCase())) seen.set(t.toLowerCase(), t);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

/** Public fields only: seller name, phone and user id never leave the server. */
const PUBLIC_FIELDS = {
  id: true,
  type: true,
  sellerType: true,
  sellerVerified: true,
  brandName: true,
  modelName: true,
  bodyType: true,
  year: true,
  price: true,
  kmDriven: true,
  owners: true,
  fuel: true,
  transmission: true,
  city: true,
  state: true,
  description: true,
  images: true,
  createdAt: true,
} as const;

/** Everything a /used-* page needs: published listings plus every brand, body type and location to filter by. */
export async function getUsedPageData(type: VehicleType) {
  const [{ currentCity }, features, rows, brands, models, cities] = await Promise.all([
    getCitiesAndCurrent(),
    getSetting("features"),
    prisma.usedVehicleListing
      .findMany({
        where: { type, status: "PUBLISHED" },
        orderBy: { createdAt: "desc" },
        take: 500,
        select: PUBLIC_FIELDS,
      })
      .catch((err) => {
        console.warn(`[used-listings] Failed to load ${type} listings:`, err instanceof Error ? err.message : err);
        return [];
      }),
    getActiveBrands(),
    getCatalogModels(),
    getCities(),
  ]);

  const listings: UsedListingView[] = features.usedMarketplace
    ? rows.map(({ createdAt, ...r }) => ({ ...r, createdAtMs: createdAt.getTime() }))
    : [];

  const statesToCities = new Map<string, Set<string>>();
  const addCity = (state: string, city: string) => {
    if (!state?.trim() || !city?.trim()) return;
    const set = statesToCities.get(state.trim()) ?? new Set<string>();
    set.add(city.trim());
    statesToCities.set(state.trim(), set);
  };
  for (const c of cities) addCity(c.state, c.name);
  for (const l of listings) addCity(l.state, l.city);

  const options: UsedFilterOptions = {
    brands: uniqueSorted([
      ...brands.filter((b) => b.types.includes(type)).map((b) => b.name),
      ...listings.map((l) => l.brandName),
    ]),
    bodyTypes: uniqueSorted([
      ...BASE_BODY_TYPES[type],
      ...models.filter((m) => m.type === type).map((m) => m.bodyType),
      ...listings.map((l) => l.bodyType),
    ]),
    locations: [...statesToCities]
      .map(([state, set]) => ({ state, cities: uniqueSorted(set) }))
      .sort((a, b) => a.state.localeCompare(b.state)),
  };

  return { currentCity, features, listings, options };
}
