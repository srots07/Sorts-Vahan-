-- New vehicle type for buses (school, staff, city, intercity, electric).
ALTER TYPE "VehicleType" ADD VALUE IF NOT EXISTS 'BUS';
