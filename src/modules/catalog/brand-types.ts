import type { PrismaClient, VehicleType } from "@prisma/client";

export const VEHICLE_TYPES = ["CAR", "BIKE", "TRUCK", "AUTO", "BUS"] as const satisfies readonly VehicleType[];

/** True when the brand sells this vehicle type. */
export const brandSells = (b: { types: readonly string[] } | null | undefined, type: string): boolean =>
  Boolean(b && b.types.includes(type));

/** The type to link a brand to when no category is in context: the first it sells, in CAR, BIKE, TRUCK, AUTO order. */
export const primaryBrandType = (b: { types: readonly string[] }, preferred?: VehicleType): VehicleType =>
  preferred && b.types.includes(preferred) ? preferred : (VEHICLE_TYPES.find((t) => b.types.includes(t)) ?? "CAR");

/** Add a type to an existing brand without removing the others (no-op when it is already there). */
export async function addBrandType(prisma: PrismaClient, slug: string, type: VehicleType): Promise<void> {
  await prisma.$executeRaw`
    UPDATE "Brand" SET "types" = array_append("types", ${type}::"VehicleType")
    WHERE "slug" = ${slug} AND NOT (${type}::"VehicleType" = ANY("types"))`;
}
