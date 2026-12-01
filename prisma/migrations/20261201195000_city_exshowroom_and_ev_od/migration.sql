-- AlterTable
ALTER TABLE "ex_showroom_prices" ADD COLUMN     "city_id" TEXT;

-- AlterTable
ALTER TABLE "insurance_od_estimate_rules" ADD COLUMN     "kw_from" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "kw_to" DOUBLE PRECISION;

-- CreateIndex
CREATE INDEX "ex_showroom_prices_variant_id_state_code_city_id_effective__idx" ON "ex_showroom_prices"("variant_id", "state_code", "city_id", "effective_from");
