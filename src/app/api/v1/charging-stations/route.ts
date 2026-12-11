import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { parseOverpassStations } from "@/lib/charging-stations";
import { json, rateLimit } from "@/modules/pricing/server/http";

export const maxDuration = 25;

const SEARCH_RADIUS_METERS = 25_000;

export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "charging-stations", 12);
  if (limited) return limited;

  const pin = req.nextUrl.searchParams.get("pin");
  const latParam = req.nextUrl.searchParams.get("lat");
  const lngParam = req.nextUrl.searchParams.get("lng");
  let latitude: number;
  let longitude: number;

  if (pin !== null) {
    if (!/^\d{6}$/.test(pin)) return json({ error: "PIN must be 6 digits." }, 400);
    const offices = await prisma.pinCode.findMany({
      where: { pin },
      select: { officeName: true, lat: true, lng: true },
      take: 50,
    });
    if (offices.length === 0) return json({ error: "PIN code not found." }, 404);
    const office = offices.find((candidate) => /\bS\.O\b/i.test(candidate.officeName) && candidate.lat !== null && candidate.lng !== null)
      ?? offices.find((candidate) => candidate.lat !== null && candidate.lng !== null);
    if (!office || office.lat === null || office.lng === null) {
      return json({ error: "No mapped coordinates are available for this PIN code." }, 422);
    }
    latitude = office.lat;
    longitude = office.lng;
  } else {
    if (latParam === null || lngParam === null) {
      return json({ error: "Provide a six-digit PIN or both latitude and longitude." }, 400);
    }
    latitude = Number(latParam);
    longitude = Number(lngParam);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < 5 || latitude > 38 || longitude < 66 || longitude > 99) {
      return json({ error: "Location must be within India." }, 400);
    }
  }

  const query = [
    "[out:json][timeout:15];",
    "(",
    `node["amenity"="charging_station"](around:${SEARCH_RADIUS_METERS},${latitude},${longitude});`,
    `way["amenity"="charging_station"](around:${SEARCH_RADIUS_METERS},${latitude},${longitude});`,
    `relation["amenity"="charging_station"](around:${SEARCH_RADIUS_METERS},${latitude},${longitude});`,
    ");out center tags;",
  ].join("");
  const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;

  let response: Response;
  try {
    response = await fetch(url, {
      headers: { "User-Agent": "SortsVahan/1.0 (https://sorts-vahan.vercel.app)" },
      next: { revalidate: 600 },
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    console.error("OpenStreetMap charging-station search failed", error);
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return json(
      { error: timedOut ? "Charging-station data took too long to respond. Please try again." : "Charging-station data is temporarily unavailable." },
      timedOut ? 504 : 503,
    );
  }

  if (!response.ok) {
    console.error(`OpenStreetMap charging-station search returned ${response.status}`);
    return json({ error: "Charging-station data is temporarily unavailable." }, 503);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    console.error("OpenStreetMap returned invalid charging-station data", error);
    return json({ error: "Charging-station data could not be read. Please try again." }, 502);
  }

  let stations;
  try {
    stations = parseOverpassStations(payload, { latitude, longitude });
  } catch (error) {
    console.error("OpenStreetMap returned an unexpected charging-station response", error);
    return json({ error: "Charging-station data could not be read. Please try again." }, 502);
  }

  return json({
    center: { latitude, longitude },
    radius_km: SEARCH_RADIUS_METERS / 1000,
    source: "OpenStreetMap contributors",
    attribution: "Data © OpenStreetMap contributors, available under ODbL.",
    stations,
  });
}
