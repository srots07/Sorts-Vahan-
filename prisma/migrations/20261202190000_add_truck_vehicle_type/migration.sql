-- Add TRUCK to VehicleType and BrandType enums for Commercial Vehicles (TrucksDekho catalog)
ALTER TYPE "VehicleType" ADD VALUE IF NOT EXISTS 'TRUCK';
ALTER TYPE "BrandType" ADD VALUE IF NOT EXISTS 'TRUCK';
