export interface ChargingStation {
  id: string;
  name: string;
  operator: string | null;
  address: string | null;
  connectors: string[];
  power: string | null;
  latitude: number;
  longitude: number;
  distanceKm: number;
  mapUrl: string;
}

interface Coordinates {
  latitude: number;
  longitude: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function coordinate(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function distanceKm(from: Coordinates, to: Coordinates): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latitudeDelta = radians(to.latitude - from.latitude);
  const longitudeDelta = radians(to.longitude - from.longitude);
  const a = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude))
    * Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function parseOverpassStations(payload: unknown, origin: Coordinates): ChargingStation[] {
  if (!isRecord(payload) || !Array.isArray(payload.elements)) {
    throw new Error("Unexpected OpenStreetMap response.");
  }

  const stations = payload.elements.flatMap((element): ChargingStation[] => {
    if (!isRecord(element) || (typeof element.id !== "number" && typeof element.id !== "string")) return [];
    const tags = isRecord(element.tags) ? element.tags : {};
    const center = isRecord(element.center) ? element.center : {};
    const latitude = coordinate(element.lat) ?? coordinate(center.lat);
    const longitude = coordinate(element.lon) ?? coordinate(center.lon);
    if (latitude === null || longitude === null) return [];

    const type = text(element.type) ?? "element";
    const connectorEntries = Object.entries(tags)
      .filter(([key, value]) => key.startsWith("socket:") && value !== "no" && value !== "0")
      .map(([key]) => key.slice("socket:".length).replace(/_/g, " ").toUpperCase());
    const address = [
      text(tags["addr:street"]),
      text(tags["addr:place"]),
      text(tags["addr:city"]),
    ].filter((part): part is string => part !== null).join(", ");

    return [{
      id: `${type}-${element.id}`,
      name: text(tags.name) ?? "Unnamed charging station",
      operator: text(tags.operator),
      address: address || null,
      connectors: connectorEntries,
      power: text(tags["maxpower"]) ?? text(tags.capacity),
      latitude,
      longitude,
      distanceKm: distanceKm(origin, { latitude, longitude }),
      mapUrl: `https://www.openstreetmap.org/${encodeURIComponent(type)}/${encodeURIComponent(String(element.id))}`,
    }];
  });

  return stations.sort((a, b) => a.distanceKm - b.distanceKm);
}
