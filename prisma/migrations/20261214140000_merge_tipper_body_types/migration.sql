-- "Heavy Duty Tipper" and "Tipper" showed as two identical body-type cards: merge into "Tipper".
UPDATE "Model" SET "bodyType" = 'Tipper' WHERE "type" = 'TRUCK' AND "bodyType" = 'Heavy Duty Tipper';
UPDATE "UsedVehicleListing" SET "bodyType" = 'Tipper' WHERE "type" = 'TRUCK' AND "bodyType" = 'Heavy Duty Tipper';
