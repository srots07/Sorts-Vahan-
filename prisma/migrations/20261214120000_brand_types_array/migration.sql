-- Replace Brand.type (single BrandType, with an ambiguous BOTH) by Brand.types (a list of VehicleType).
ALTER TABLE "Brand" ADD COLUMN "types" "VehicleType"[] NOT NULL DEFAULT ARRAY[]::"VehicleType"[];

-- Each brand gets its old type (unless BOTH) plus the type of every model it already has.
UPDATE "Brand" b
SET "types" = COALESCE((
  SELECT array_agg(DISTINCT t ORDER BY t)
  FROM (
    SELECT b."type"::text::"VehicleType" AS t WHERE b."type"::text <> 'BOTH'
    UNION
    SELECT m."type" FROM "Model" m WHERE m."brandId" = b."id"
  ) x
), ARRAY[]::"VehicleType"[]);

-- A BOTH brand with no models yet keeps its old meaning: car and bike.
UPDATE "Brand" SET "types" = ARRAY['CAR', 'BIKE']::"VehicleType"[]
WHERE "type"::text = 'BOTH' AND cardinality("types") = 0;

ALTER TABLE "Brand" ALTER COLUMN "types" DROP DEFAULT;
ALTER TABLE "Brand" ADD CONSTRAINT "Brand_types_not_empty" CHECK (cardinality("types") > 0);
CREATE INDEX "Brand_types_idx" ON "Brand" USING GIN ("types");

ALTER TABLE "Brand" DROP COLUMN "type";
DROP TYPE "BrandType";
