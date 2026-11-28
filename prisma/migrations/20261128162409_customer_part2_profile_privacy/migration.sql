-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "user_id" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "deletion_requested_at" TIMESTAMP(3),
ADD COLUMN     "deletion_scheduled_for" TIMESTAMP(3),
ADD COLUMN     "notification_prefs" JSONB NOT NULL DEFAULT '{"transactional":true,"priceAlerts":false,"newsletter":false}',
ADD COLUMN     "preferred_brands" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "preferred_category" TEXT,
ADD COLUMN     "preferred_city" TEXT,
ADD COLUMN     "preferred_pin" TEXT,
ADD COLUMN     "preferred_state" TEXT,
ADD COLUMN     "recent_searches" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "saved_comparisons" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "onroad_price_snapshots" ADD COLUMN     "user_id" TEXT;

-- CreateTable
CREATE TABLE "email_otp_tokens" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "purpose" TEXT NOT NULL DEFAULT 'LOGIN',
    "code_hash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "used_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_otp_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consent_logs" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "granted" BOOLEAN NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consent_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "privacy_requests" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "scheduled_for" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "privacy_requests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "email_otp_tokens_email_purpose_created_at_idx" ON "email_otp_tokens"("email", "purpose", "created_at");

-- CreateIndex
CREATE INDEX "consent_logs_user_id_created_at_idx" ON "consent_logs"("user_id", "created_at");

-- CreateIndex
CREATE INDEX "privacy_requests_status_created_at_idx" ON "privacy_requests"("status", "created_at");

-- CreateIndex
CREATE INDEX "privacy_requests_user_id_created_at_idx" ON "privacy_requests"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "consent_logs" ADD CONSTRAINT "consent_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "privacy_requests" ADD CONSTRAINT "privacy_requests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
