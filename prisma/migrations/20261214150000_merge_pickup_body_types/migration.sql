-- Trucks: "Pickup" and "Pickup Truck" are the same body type: keep "Pickup Truck". Car pickups keep "Pickup".
UPDATE "Model" SET "bodyType" = 'Pickup Truck' WHERE "type" = 'TRUCK' AND "bodyType" = 'Pickup';
UPDATE "UsedVehicleListing" SET "bodyType" = 'Pickup Truck' WHERE "type" = 'TRUCK' AND "bodyType" = 'Pickup';
