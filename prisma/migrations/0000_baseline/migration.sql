-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "VehicleType" AS ENUM ('CAR', 'BIKE');

-- CreateEnum
CREATE TYPE "BrandType" AS ENUM ('CAR', 'BIKE', 'BOTH');

-- CreateEnum
CREATE TYPE "ModelStatus" AS ENUM ('DRAFT', 'RUMOURED', 'UPCOMING', 'LAUNCHED', 'DISCONTINUED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "MediaKind" AS ENUM ('OVERVIEW', 'EXTERIOR', 'INTERIOR', 'INFOTAINMENT', 'DASHBOARD', 'SEATS', 'BOOT', 'ENGINE', 'WHEELS', 'SPY', 'VIDEO', 'SPIN_360', 'DEPTH');

-- CreateEnum
CREATE TYPE "FeatureValueType" AS ENUM ('BOOLEAN', 'NUMBER', 'TEXT', 'ENUM');

-- CreateEnum
CREATE TYPE "FeatureAvailability" AS ENUM ('AVAILABLE', 'NOT_AVAILABLE', 'NOT_APPLICABLE', 'NOT_VERIFIED');

-- CreateEnum
CREATE TYPE "NcapAgency" AS ENUM ('BHARAT_NCAP', 'GLOBAL_NCAP', 'ASEAN_NCAP', 'NONE');

-- CreateEnum
CREATE TYPE "ArticleKind" AS ENUM ('NEWS', 'EXPERT_REVIEW', 'VIDEO');

-- CreateEnum
CREATE TYPE "PublishStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'PUBLISHED');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "AdPlacement" AS ENUM ('HOME_HERO', 'HOME_RAIL', 'LISTING_INLINE', 'MODEL_SIDEBAR', 'NEWS_INLINE', 'SEARCH_TOP');

-- CreateEnum
CREATE TYPE "AdStatus" AS ENUM ('ACTIVE', 'PAUSED', 'ENDED');

-- CreateEnum
CREATE TYPE "AdEventKind" AS ENUM ('IMPRESSION', 'CLICK');

-- CreateEnum
CREATE TYPE "LeadKind" AS ENUM ('OFFER', 'TEST_DRIVE', 'ONROAD', 'LOAN');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('NEW', 'SENT', 'CONTACTED', 'CLOSED');

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'EDITOR', 'AD_MANAGER', 'DATA_ENTRY', 'ADMIN', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('OPEN', 'RESOLVED', 'DISMISSED');

-- CreateEnum
CREATE TYPE "PricingComponent" AS ENUM ('ROAD_TAX', 'REGISTRATION', 'RC_CARD', 'HSRP', 'HYPOTHECATION', 'FASTAG', 'TCS', 'CESS', 'GREEN_TAX', 'OTHER');

-- CreateEnum
CREATE TYPE "VehicleUsage" AS ENUM ('PRIVATE', 'COMMERCIAL');

-- CreateEnum
CREATE TYPE "RuleStatus" AS ENUM ('DRAFT', 'ACTIVE', 'RETIRED');

-- CreateEnum
CREATE TYPE "OfferType" AS ENUM ('MANUFACTURER', 'DEALER', 'EXCHANGE', 'CORPORATE', 'FESTIVAL', 'CASH', 'SCRAPPAGE', 'EV_INCENTIVE');

-- CreateEnum
CREATE TYPE "SnapshotStatus" AS ENUM ('ESTIMATE', 'DEALER_CONFIRMED');

-- CreateEnum
CREATE TYPE "InsuranceAddon" AS ENUM ('ZERO_DEP', 'ENGINE_PROTECT', 'RSA', 'PA_COVER');

-- CreateTable
CREATE TABLE "Brand" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" "BrandType" NOT NULL,
    "logo" TEXT NOT NULL,
    "country" TEXT NOT NULL,
    "about" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Brand_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Model" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "type" "VehicleType" NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "bodyType" TEXT NOT NULL,
    "segment" TEXT NOT NULL,
    "status" "ModelStatus" NOT NULL DEFAULT 'LAUNCHED',
    "launchDate" TIMESTAMP(3),
    "expectedPriceMin" INTEGER,
    "expectedPriceMax" INTEGER,
    "heroFeatured" BOOLEAN NOT NULL DEFAULT false,
    "popularity" INTEGER NOT NULL DEFAULT 50,
    "expertScore" DOUBLE PRECISION,
    "expertScores" JSONB,
    "summary" TEXT NOT NULL,
    "pros" TEXT[],
    "cons" TEXT[],
    "verdict" TEXT,
    "glbUrl" TEXT,
    "usdzUrl" TEXT,
    "spin360Frames" TEXT[],
    "hotspots" JSONB,
    "brochureUrl" TEXT,
    "seoTitle" TEXT,
    "seoDesc" TEXT,
    "seoKeywords" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "modelYear" INTEGER,
    "generation" TEXT,
    "description" TEXT,
    "seating" INTEGER,
    "showroomChannel" TEXT,
    "dimensions" JSONB,
    "chassis" JSONB,
    "sectionReviews" JSONB,
    "dataSource" TEXT,
    "lastVerifiedAt" TIMESTAMP(3),
    "isSample" BOOLEAN NOT NULL DEFAULT true,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Model_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Variant" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "trimRank" INTEGER NOT NULL DEFAULT 1,
    "fuel" TEXT NOT NULL,
    "transmission" TEXT NOT NULL,
    "transmissionId" TEXT,
    "drivetrain" TEXT,
    "availability" TEXT,
    "description" TEXT,
    "exShowroomPrice" INTEGER NOT NULL,
    "isBase" BOOLEAN NOT NULL DEFAULT false,
    "isTop" BOOLEAN NOT NULL DEFAULT false,
    "status" "PublishStatus" NOT NULL DEFAULT 'PUBLISHED',
    "specs" JSONB NOT NULL,
    "features" JSONB NOT NULL,
    "overrides" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Variant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PriceHistory" (
    "id" TEXT NOT NULL,
    "variantId" TEXT NOT NULL,
    "oldPrice" INTEGER NOT NULL,
    "newPrice" INTEGER NOT NULL,
    "changedBy" TEXT NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PriceHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Colour" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "hex" TEXT NOT NULL,
    "hex2" TEXT,
    "imageUrl" TEXT,
    "priceDelta" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "Colour_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Media" (
    "id" TEXT NOT NULL,
    "modelId" TEXT,
    "articleId" TEXT,
    "kind" "MediaKind" NOT NULL,
    "url" TEXT NOT NULL,
    "alt" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "City" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isPopular" BOOLEAN NOT NULL DEFAULT false,
    "stateCode" TEXT,
    "districtId" TEXT,

    CONSTRAINT "City_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OnRoadRule" (
    "id" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "type" "VehicleType" NOT NULL,
    "fuel" TEXT NOT NULL,
    "priceFrom" INTEGER NOT NULL,
    "priceTo" INTEGER NOT NULL,
    "rtoPct" DOUBLE PRECISION NOT NULL,
    "insurancePct" DOUBLE PRECISION NOT NULL,
    "fixedFees" INTEGER NOT NULL,

    CONSTRAINT "OnRoadRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Dealer" (
    "id" TEXT NOT NULL,
    "brandId" TEXT NOT NULL,
    "cityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "lat" DOUBLE PRECISION NOT NULL,
    "lng" DOUBLE PRECISION NOT NULL,
    "phone" TEXT NOT NULL,
    "hours" TEXT NOT NULL,
    "email" TEXT NOT NULL,

    CONSTRAINT "Dealer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Article" (
    "id" TEXT NOT NULL,
    "kind" "ArticleKind" NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "bodyMDX" TEXT NOT NULL,
    "coverUrl" TEXT NOT NULL,
    "videoUrl" TEXT,
    "authorId" TEXT NOT NULL,
    "status" "PublishStatus" NOT NULL DEFAULT 'PUBLISHED',
    "publishAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tags" TEXT[],
    "modelIds" TEXT[],
    "brandIds" TEXT[],
    "readingMinutes" INTEGER NOT NULL DEFAULT 4,
    "durationSec" INTEGER,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Article_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Review" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "ratings" JSONB NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "ownershipMonths" INTEGER NOT NULL DEFAULT 6,
    "kmDriven" INTEGER NOT NULL DEFAULT 5000,
    "reportedMileage" DOUBLE PRECISION,
    "helpful" INTEGER NOT NULL DEFAULT 0,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "rejectReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FAQ" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "FAQ_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Ad" (
    "id" TEXT NOT NULL,
    "advertiser" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "cta" TEXT NOT NULL,
    "link" TEXT NOT NULL,
    "imageDesktop" TEXT NOT NULL,
    "imageMobile" TEXT NOT NULL,
    "placement" "AdPlacement" NOT NULL,
    "targeting" JSONB NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 1,
    "dailyCap" INTEGER NOT NULL DEFAULT 10000,
    "status" "AdStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Ad_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdEvent" (
    "id" TEXT NOT NULL,
    "adId" TEXT NOT NULL,
    "kind" "AdEventKind" NOT NULL,
    "ts" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "page" TEXT NOT NULL,
    "city" TEXT,

    CONSTRAINT "AdEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "kind" "LeadKind" NOT NULL,
    "modelId" TEXT NOT NULL,
    "variantId" TEXT,
    "cityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "consent" BOOLEAN NOT NULL DEFAULT true,
    "dealerId" TEXT,
    "status" "LeadStatus" NOT NULL DEFAULT 'NEW',
    "source" TEXT NOT NULL DEFAULT 'web',
    "otpVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LaunchAlert" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "userId" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "channel" TEXT NOT NULL DEFAULT 'EMAIL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LaunchAlert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "passwordHash" TEXT,
    "twoFaEnabled" BOOLEAN NOT NULL DEFAULT false,
    "role" "UserRole" NOT NULL DEFAULT 'USER',
    "savedModelIds" TEXT[],
    "registrationLocation" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entity" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "diff" JSONB,
    "ts" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SpecReport" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SpecReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ViewEvent" (
    "id" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "citySlug" TEXT,
    "ts" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ViewEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteSetting" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedBy" TEXT,

    CONSTRAINT "SiteSetting_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "OtpChallenge" (
    "id" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OtpChallenge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "states" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "states_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "districts" (
    "id" TEXT NOT NULL,
    "state_code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,

    CONSTRAINT "districts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pin_codes" (
    "id" TEXT NOT NULL,
    "pin" TEXT NOT NULL,
    "office_name" TEXT NOT NULL,
    "district_id" TEXT NOT NULL,
    "state_code" TEXT NOT NULL,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,

    CONSTRAINT "pin_codes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "rto_offices" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "state_code" TEXT NOT NULL,
    "district_id" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "source" TEXT NOT NULL DEFAULT 'admin',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rto_offices_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "pin_rto_map" (
    "pin" TEXT NOT NULL,
    "rto_code" TEXT NOT NULL,
    "is_default" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "pin_rto_map_pkey" PRIMARY KEY ("pin","rto_code")
);

-- CreateTable
CREATE TABLE "ex_showroom_prices" (
    "id" TEXT NOT NULL,
    "variant_id" TEXT NOT NULL,
    "state_code" TEXT,
    "price_paise" BIGINT NOT NULL,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "source" TEXT NOT NULL,
    "source_url" TEXT,
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ex_showroom_prices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pricing_rules" (
    "id" TEXT NOT NULL,
    "component" "PricingComponent" NOT NULL,
    "state_code" TEXT,
    "vehicle_type" "VehicleType",
    "fuels" TEXT[],
    "usage" "VehicleUsage" NOT NULL DEFAULT 'PRIVATE',
    "conditions" JSONB NOT NULL DEFAULT '{}',
    "calc" JSONB NOT NULL,
    "label" TEXT,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "priority" INTEGER NOT NULL DEFAULT 0,
    "source_title" TEXT NOT NULL,
    "source_url" TEXT,
    "notification_no" TEXT,
    "is_sample" BOOLEAN NOT NULL DEFAULT false,
    "status" "RuleStatus" NOT NULL DEFAULT 'DRAFT',
    "created_by" TEXT,
    "verified_by" TEXT,
    "verified_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "pricing_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurance_tp_rates" (
    "id" TEXT NOT NULL,
    "vehicle_type" "VehicleType" NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'CC',
    "cc_or_kw_from" INTEGER NOT NULL,
    "cc_or_kw_to" INTEGER,
    "term_years" INTEGER NOT NULL,
    "premium_paise" BIGINT NOT NULL,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "source" TEXT NOT NULL,

    CONSTRAINT "insurance_tp_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurance_od_estimate_rules" (
    "id" TEXT NOT NULL,
    "vehicle_type" "VehicleType" NOT NULL,
    "state_code" TEXT,
    "zone" TEXT NOT NULL DEFAULT 'ALL',
    "cc_from" INTEGER NOT NULL DEFAULT 0,
    "cc_to" INTEGER,
    "age_band" TEXT NOT NULL DEFAULT 'NEW',
    "fuels" TEXT[],
    "rate_pct" DOUBLE PRECISION NOT NULL,
    "depreciation_pct" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "includes_tp" BOOLEAN NOT NULL DEFAULT false,
    "gst_pct" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "source" TEXT NOT NULL,
    "is_sample" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "insurance_od_estimate_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurance_addon_rates" (
    "id" TEXT NOT NULL,
    "vehicle_type" "VehicleType" NOT NULL,
    "addon" "InsuranceAddon" NOT NULL,
    "calc" JSONB NOT NULL,
    "effective_from" TIMESTAMP(3) NOT NULL,
    "effective_to" TIMESTAMP(3),
    "source" TEXT NOT NULL,

    CONSTRAINT "insurance_addon_rates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "insurance_quotes" (
    "id" TEXT NOT NULL,
    "variant_id" TEXT NOT NULL,
    "rto_code" TEXT,
    "state_code" TEXT NOT NULL,
    "insurer" TEXT NOT NULL,
    "idv_paise" BIGINT NOT NULL,
    "od_paise" BIGINT NOT NULL,
    "tp_paise" BIGINT NOT NULL,
    "pa_cover_paise" BIGINT NOT NULL DEFAULT 0,
    "addons" JSONB NOT NULL DEFAULT '{}',
    "gst_paise" BIGINT NOT NULL,
    "total_paise" BIGINT NOT NULL,
    "valid_until" TIMESTAMP(3) NOT NULL,
    "provider_ref" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "insurance_quotes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle_offers" (
    "id" TEXT NOT NULL,
    "variant_id" TEXT,
    "model_id" TEXT,
    "type" "OfferType" NOT NULL,
    "title" TEXT NOT NULL,
    "amount_paise" BIGINT,
    "pct" DOUBLE PRECISION,
    "state_codes" TEXT[],
    "city_ids" TEXT[],
    "eligibility" JSONB NOT NULL DEFAULT '{}',
    "valid_from" TIMESTAMP(3) NOT NULL,
    "valid_to" TIMESTAMP(3) NOT NULL,
    "stackable" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "vehicle_offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accessories" (
    "id" TEXT NOT NULL,
    "variant_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "price_paise" BIGINT NOT NULL,
    "optional" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "accessories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "onroad_price_snapshots" (
    "id" TEXT NOT NULL,
    "variant_id" TEXT NOT NULL,
    "state_code" TEXT NOT NULL,
    "rto_code" TEXT,
    "inputs" JSONB NOT NULL,
    "lines" JSONB NOT NULL,
    "total_paise" BIGINT,
    "rule_ids" TEXT[],
    "status" "SnapshotStatus" NOT NULL,
    "created_by" TEXT,
    "calculated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "onroad_price_snapshots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "powertrains" (
    "id" TEXT NOT NULL,
    "model_id" TEXT NOT NULL,
    "fuel" TEXT NOT NULL,
    "engine_name" TEXT NOT NULL,
    "engine_cc" INTEGER,
    "cylinders" INTEGER,
    "power_bhp" DOUBLE PRECISION,
    "power_rpm" INTEGER,
    "torque_nm" DOUBLE PRECISION,
    "torque_rpm" INTEGER,
    "emission_norm" TEXT,
    "turbo" BOOLEAN NOT NULL DEFAULT false,
    "idleStartStop" BOOLEAN NOT NULL DEFAULT false,
    "battery_kwh" DOUBLE PRECISION,
    "motor_kw" DOUBLE PRECISION,
    "range_km_claimed" INTEGER,
    "charge_ac_hours" DOUBLE PRECISION,
    "charge_dc_mins" INTEGER,
    "charger_type" TEXT,
    "cng_tank_litres" DOUBLE PRECISION,
    "petrol_tank_litres" DOUBLE PRECISION,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "powertrains_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transmissions" (
    "id" TEXT NOT NULL,
    "powertrain_id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "gears" INTEGER,
    "paddle_shifters" BOOLEAN NOT NULL DEFAULT false,
    "arai_mileage" DOUBLE PRECISION,
    "real_world_mileage" DOUBLE PRECISION,
    "zero_to_60" DOUBLE PRECISION,
    "zero_to_100" DOUBLE PRECISION,
    "top_speed" INTEGER,

    CONSTRAINT "transmissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feature_catalog" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "group" TEXT NOT NULL,
    "type" "FeatureValueType" NOT NULL DEFAULT 'BOOLEAN',
    "unit" TEXT,
    "options" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "applies_to" TEXT NOT NULL DEFAULT 'BOTH',
    "is_key" BOOLEAN NOT NULL DEFAULT false,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "feature_catalog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "feature_values" (
    "id" TEXT NOT NULL,
    "variant_id" TEXT NOT NULL,
    "feature_key" TEXT NOT NULL,
    "value" TEXT,
    "availability" "FeatureAvailability" NOT NULL DEFAULT 'AVAILABLE',

    CONSTRAINT "feature_values_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "safety_ratings" (
    "id" TEXT NOT NULL,
    "model_id" TEXT NOT NULL,
    "agency" "NcapAgency" NOT NULL DEFAULT 'NONE',
    "adult_stars" DOUBLE PRECISION,
    "child_stars" DOUBLE PRECISION,
    "tested_year" INTEGER,
    "report_url" TEXT,

    CONSTRAINT "safety_ratings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "model_highlights" (
    "id" TEXT NOT NULL,
    "model_id" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "caption" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'HIGHLIGHT',
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "model_highlights_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "model_updates" (
    "id" TEXT NOT NULL,
    "model_id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "headline" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "kind" TEXT NOT NULL DEFAULT 'OTHER',

    CONSTRAINT "model_updates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehicle_import_jobs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "total_rows" INTEGER NOT NULL,
    "created_count" INTEGER NOT NULL DEFAULT 0,
    "updated_count" INTEGER NOT NULL DEFAULT 0,
    "error_count" INTEGER NOT NULL DEFAULT 0,
    "errors" JSONB NOT NULL DEFAULT '[]',
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vehicle_import_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Brand_slug_key" ON "Brand"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Model_slug_key" ON "Model"("slug");

-- CreateIndex
CREATE INDEX "Model_type_status_idx" ON "Model"("type", "status");

-- CreateIndex
CREATE INDEX "Model_brandId_idx" ON "Model"("brandId");

-- CreateIndex
CREATE INDEX "Variant_modelId_idx" ON "Variant"("modelId");

-- CreateIndex
CREATE INDEX "Colour_modelId_idx" ON "Colour"("modelId");

-- CreateIndex
CREATE INDEX "Media_modelId_idx" ON "Media"("modelId");

-- CreateIndex
CREATE UNIQUE INDEX "City_slug_key" ON "City"("slug");

-- CreateIndex
CREATE INDEX "City_stateCode_idx" ON "City"("stateCode");

-- CreateIndex
CREATE INDEX "OnRoadRule_state_type_idx" ON "OnRoadRule"("state", "type");

-- CreateIndex
CREATE INDEX "Dealer_brandId_cityId_idx" ON "Dealer"("brandId", "cityId");

-- CreateIndex
CREATE UNIQUE INDEX "Article_slug_key" ON "Article"("slug");

-- CreateIndex
CREATE INDEX "Article_kind_status_publishAt_idx" ON "Article"("kind", "status", "publishAt");

-- CreateIndex
CREATE INDEX "Review_modelId_status_idx" ON "Review"("modelId", "status");

-- CreateIndex
CREATE INDEX "FAQ_modelId_idx" ON "FAQ"("modelId");

-- CreateIndex
CREATE INDEX "Ad_placement_status_idx" ON "Ad"("placement", "status");

-- CreateIndex
CREATE INDEX "AdEvent_adId_kind_ts_idx" ON "AdEvent"("adId", "kind", "ts");

-- CreateIndex
CREATE INDEX "Lead_status_createdAt_idx" ON "Lead"("status", "createdAt");

-- CreateIndex
CREATE INDEX "LaunchAlert_modelId_idx" ON "LaunchAlert"("modelId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "AuditLog_entity_ts_idx" ON "AuditLog"("entity", "ts");

-- CreateIndex
CREATE INDEX "ViewEvent_ts_modelId_idx" ON "ViewEvent"("ts", "modelId");

-- CreateIndex
CREATE INDEX "OtpChallenge_phone_createdAt_idx" ON "OtpChallenge"("phone", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "states_name_key" ON "states"("name");

-- CreateIndex
CREATE UNIQUE INDEX "districts_state_code_slug_key" ON "districts"("state_code", "slug");

-- CreateIndex
CREATE INDEX "pin_codes_pin_idx" ON "pin_codes"("pin");

-- CreateIndex
CREATE INDEX "pin_codes_district_id_idx" ON "pin_codes"("district_id");

-- CreateIndex
CREATE INDEX "rto_offices_state_code_idx" ON "rto_offices"("state_code");

-- CreateIndex
CREATE INDEX "pin_rto_map_pin_idx" ON "pin_rto_map"("pin");

-- CreateIndex
CREATE INDEX "ex_showroom_prices_variant_id_state_code_effective_from_idx" ON "ex_showroom_prices"("variant_id", "state_code", "effective_from");

-- CreateIndex
CREATE INDEX "pricing_rules_status_component_state_code_idx" ON "pricing_rules"("status", "component", "state_code");

-- CreateIndex
CREATE INDEX "insurance_quotes_variant_id_state_code_valid_until_idx" ON "insurance_quotes"("variant_id", "state_code", "valid_until");

-- CreateIndex
CREATE INDEX "vehicle_offers_model_id_valid_to_idx" ON "vehicle_offers"("model_id", "valid_to");

-- CreateIndex
CREATE INDEX "accessories_variant_id_idx" ON "accessories"("variant_id");

-- CreateIndex
CREATE INDEX "onroad_price_snapshots_variant_id_state_code_calculated_at_idx" ON "onroad_price_snapshots"("variant_id", "state_code", "calculated_at");

-- CreateIndex
CREATE INDEX "powertrains_model_id_idx" ON "powertrains"("model_id");

-- CreateIndex
CREATE INDEX "transmissions_powertrain_id_idx" ON "transmissions"("powertrain_id");

-- CreateIndex
CREATE UNIQUE INDEX "feature_catalog_key_key" ON "feature_catalog"("key");

-- CreateIndex
CREATE INDEX "feature_catalog_group_order_idx" ON "feature_catalog"("group", "order");

-- CreateIndex
CREATE INDEX "feature_values_variant_id_idx" ON "feature_values"("variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "feature_values_variant_id_feature_key_key" ON "feature_values"("variant_id", "feature_key");

-- CreateIndex
CREATE UNIQUE INDEX "safety_ratings_model_id_key" ON "safety_ratings"("model_id");

-- CreateIndex
CREATE INDEX "model_highlights_model_id_idx" ON "model_highlights"("model_id");

-- CreateIndex
CREATE INDEX "model_updates_model_id_date_idx" ON "model_updates"("model_id", "date");

-- CreateIndex
CREATE INDEX "vehicle_import_jobs_created_at_idx" ON "vehicle_import_jobs"("created_at");

-- AddForeignKey
ALTER TABLE "Model" ADD CONSTRAINT "Model_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Variant" ADD CONSTRAINT "Variant_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Variant" ADD CONSTRAINT "Variant_transmissionId_fkey" FOREIGN KEY ("transmissionId") REFERENCES "transmissions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PriceHistory" ADD CONSTRAINT "PriceHistory_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "Variant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Colour" ADD CONSTRAINT "Colour_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Media" ADD CONSTRAINT "Media_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Media" ADD CONSTRAINT "Media_articleId_fkey" FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "City" ADD CONSTRAINT "City_stateCode_fkey" FOREIGN KEY ("stateCode") REFERENCES "states"("code") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "City" ADD CONSTRAINT "City_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "districts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dealer" ADD CONSTRAINT "Dealer_brandId_fkey" FOREIGN KEY ("brandId") REFERENCES "Brand"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Dealer" ADD CONSTRAINT "Dealer_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Article" ADD CONSTRAINT "Article_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Review" ADD CONSTRAINT "Review_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FAQ" ADD CONSTRAINT "FAQ_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdEvent" ADD CONSTRAINT "AdEvent_adId_fkey" FOREIGN KEY ("adId") REFERENCES "Ad"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_variantId_fkey" FOREIGN KEY ("variantId") REFERENCES "Variant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_cityId_fkey" FOREIGN KEY ("cityId") REFERENCES "City"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_dealerId_fkey" FOREIGN KEY ("dealerId") REFERENCES "Dealer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaunchAlert" ADD CONSTRAINT "LaunchAlert_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LaunchAlert" ADD CONSTRAINT "LaunchAlert_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SpecReport" ADD CONSTRAINT "SpecReport_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ViewEvent" ADD CONSTRAINT "ViewEvent_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "districts" ADD CONSTRAINT "districts_state_code_fkey" FOREIGN KEY ("state_code") REFERENCES "states"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pin_codes" ADD CONSTRAINT "pin_codes_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rto_offices" ADD CONSTRAINT "rto_offices_state_code_fkey" FOREIGN KEY ("state_code") REFERENCES "states"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "rto_offices" ADD CONSTRAINT "rto_offices_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pin_rto_map" ADD CONSTRAINT "pin_rto_map_rto_code_fkey" FOREIGN KEY ("rto_code") REFERENCES "rto_offices"("code") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "powertrains" ADD CONSTRAINT "powertrains_model_id_fkey" FOREIGN KEY ("model_id") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transmissions" ADD CONSTRAINT "transmissions_powertrain_id_fkey" FOREIGN KEY ("powertrain_id") REFERENCES "powertrains"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feature_values" ADD CONSTRAINT "feature_values_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "Variant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feature_values" ADD CONSTRAINT "feature_values_feature_key_fkey" FOREIGN KEY ("feature_key") REFERENCES "feature_catalog"("key") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "safety_ratings" ADD CONSTRAINT "safety_ratings_model_id_fkey" FOREIGN KEY ("model_id") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "model_highlights" ADD CONSTRAINT "model_highlights_model_id_fkey" FOREIGN KEY ("model_id") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "model_updates" ADD CONSTRAINT "model_updates_model_id_fkey" FOREIGN KEY ("model_id") REFERENCES "Model"("id") ON DELETE CASCADE ON UPDATE CASCADE;

