-- LCV, ICV and Medium Duty Truck showed as three identical body-type cards: merge them into "Commercial Truck".
UPDATE "Model" SET "bodyType" = 'Commercial Truck'
WHERE "type" = 'TRUCK' AND "bodyType" IN ('Light Commercial (LCV)', 'Intermediate Commercial (ICV)', 'Medium Duty Truck');

UPDATE "UsedVehicleListing" SET "bodyType" = 'Commercial Truck'
WHERE "type" = 'TRUCK' AND "bodyType" IN ('Light Commercial (LCV)', 'Intermediate Commercial (ICV)', 'Medium Duty Truck');
