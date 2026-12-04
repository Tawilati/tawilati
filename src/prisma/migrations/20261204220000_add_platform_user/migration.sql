BEGIN;

-- CreateEnum
CREATE TYPE "RegistrationStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "RegistrationSource" AS ENUM ('PUBLIC', 'MANUAL');

-- CreateEnum
CREATE TYPE "RegistrationOption" AS ENUM ('FREE_TRIAL', 'MONTHLY', 'YEARLY');

-- CreateEnum
CREATE TYPE "SubscriptionStatus" AS ENUM ('INACTIVE', 'TRIAL', 'ACTIVE', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "BillingCycle" AS ENUM ('MONTHLY', 'YEARLY');

-- CreateEnum
CREATE TYPE "SubscriptionPaymentMethod" AS ENUM ('CASH', 'BANK_TRANSFER', 'OTHER');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('BUSINESS_CREATED', 'BUSINESS_UPDATED', 'BUSINESS_APPROVED', 'BUSINESS_REJECTED', 'BUSINESS_SUSPENDED', 'BUSINESS_REACTIVATED', 'TRIAL_CONFIGURED', 'TRIAL_ACTIVATED', 'SUBSCRIPTION_ACTIVATED', 'SUBSCRIPTION_RENEWED', 'SUBSCRIPTION_CANCELLED', 'PRICE_UPDATED', 'BILLING_CYCLE_CHANGED', 'PAYMENT_RECORDED', 'OWNER_PASSWORD_RESET', 'OWNER_INVITATION_REISSUED');

-- AlterTable
ALTER TABLE "Business" ADD COLUMN     "approvedAt" TIMESTAMP(3),
ADD COLUMN     "approvedById" TEXT,
ADD COLUMN     "isSuspended" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "registrationOption" "RegistrationOption" NOT NULL DEFAULT 'MONTHLY',
ADD COLUMN     "registrationSource" "RegistrationSource" NOT NULL DEFAULT 'PUBLIC',
ADD COLUMN     "registrationStatus" "RegistrationStatus" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "rejectionReason" TEXT,
ADD COLUMN     "suspendedAt" TIMESTAMP(3),
ADD COLUMN     "suspensionReason" TEXT,
ADD COLUMN     "trialUsedAt" TIMESTAMP(3),
ADD COLUMN     "updatedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "passwordSetupRequired" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "PlatformUser" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "refreshTokenHash" TEXT,
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "status" "SubscriptionStatus" NOT NULL DEFAULT 'INACTIVE',
    "billingCycle" "BillingCycle",
    "trialDays" INTEGER,
    "trialStartedAt" TIMESTAMP(3),
    "trialEndsAt" TIMESTAMP(3),
    "currentPeriodStart" TIMESTAMP(3),
    "currentPeriodEnd" TIMESTAMP(3),
    "billingAnchorAt" TIMESTAMP(3),
    "currentPriceUsd" DECIMAL(12,2),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionPricing" (
    "id" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "billingCycle" "BillingCycle" NOT NULL,
    "priceUsd" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SubscriptionPricing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionPayment" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "recordedById" TEXT NOT NULL,
    "amountUsd" DECIMAL(12,2) NOT NULL,
    "unitPriceUsd" DECIMAL(12,2) NOT NULL,
    "billingCycle" "BillingCycle" NOT NULL,
    "periodCount" INTEGER NOT NULL DEFAULT 1,
    "paymentMethod" "SubscriptionPaymentMethod" NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "reference" TEXT,
    "notes" TEXT,
    "idempotencyKey" TEXT NOT NULL,
    "requestHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SubscriptionPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformAuditEvent" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "businessId" TEXT,
    "action" "AuditAction" NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "before" JSONB,
    "after" JSONB,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlatformAuditEvent_pkey" PRIMARY KEY ("id")
);

-- Initialize legacy classifications without recording approval, trial, or payment history.
UPDATE "Business"
SET "registrationStatus" = 'APPROVED',
    "updatedAt" = "createdAt";

ALTER TABLE "Business"
    ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP,
    ALTER COLUMN "updatedAt" SET NOT NULL;

INSERT INTO "Subscription" ("id", "businessId", "status", "updatedAt")
SELECT gen_random_uuid()::text, "id", 'INACTIVE', CURRENT_TIMESTAMP
FROM "Business";

-- CreateIndex
CREATE UNIQUE INDEX "PlatformUser_email_key" ON "PlatformUser"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_businessId_key" ON "Subscription"("businessId");

-- CreateIndex
CREATE INDEX "Subscription_status_currentPeriodEnd_idx" ON "Subscription"("status", "currentPeriodEnd");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionPricing_businessId_billingCycle_key" ON "SubscriptionPricing"("businessId", "billingCycle");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionPayment_idempotencyKey_key" ON "SubscriptionPayment"("idempotencyKey");

-- CreateIndex
CREATE INDEX "SubscriptionPayment_subscriptionId_paidAt_idx" ON "SubscriptionPayment"("subscriptionId", "paidAt");

-- CreateIndex
CREATE INDEX "SubscriptionPayment_paidAt_idx" ON "SubscriptionPayment"("paidAt");

-- CreateIndex
CREATE INDEX "PlatformAuditEvent_businessId_createdAt_idx" ON "PlatformAuditEvent"("businessId", "createdAt");

-- CreateIndex
CREATE INDEX "PlatformAuditEvent_actorId_createdAt_idx" ON "PlatformAuditEvent"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "PlatformAuditEvent_action_createdAt_idx" ON "PlatformAuditEvent"("action", "createdAt");

-- CreateIndex
CREATE INDEX "Business_registrationStatus_idx" ON "Business"("registrationStatus");

-- CreateIndex
CREATE INDEX "Business_isSuspended_idx" ON "Business"("isSuspended");

-- AddForeignKey
ALTER TABLE "Business" ADD CONSTRAINT "Business_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "PlatformUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionPricing" ADD CONSTRAINT "SubscriptionPricing_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionPayment" ADD CONSTRAINT "SubscriptionPayment_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "Subscription"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionPayment" ADD CONSTRAINT "SubscriptionPayment_recordedById_fkey" FOREIGN KEY ("recordedById") REFERENCES "PlatformUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlatformAuditEvent" ADD CONSTRAINT "PlatformAuditEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "PlatformUser"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlatformAuditEvent" ADD CONSTRAINT "PlatformAuditEvent_businessId_fkey" FOREIGN KEY ("businessId") REFERENCES "Business"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Invariants managed in SQL because Prisma does not express these checks.
ALTER TABLE "Business"
    ADD CONSTRAINT "Business_public_registration_option_check"
        CHECK ("registrationSource" <> 'PUBLIC' OR "registrationOption" IN ('MONTHLY', 'YEARLY'));

ALTER TABLE "Subscription"
    ADD CONSTRAINT "Subscription_trial_days_check" CHECK ("trialDays" > 0),
    ADD CONSTRAINT "Subscription_trial_dates_check" CHECK ("trialStartedAt" < "trialEndsAt"),
    ADD CONSTRAINT "Subscription_period_dates_check" CHECK ("currentPeriodStart" < "currentPeriodEnd"),
    ADD CONSTRAINT "Subscription_current_price_check"
        CHECK ("currentPriceUsd" > 0 AND "currentPriceUsd" <> 'NaN'::numeric),
    ADD CONSTRAINT "Subscription_trial_state_check"
        CHECK ("status" <> 'TRIAL' OR (
            "trialDays" IS NOT NULL AND "trialStartedAt" IS NOT NULL AND "trialEndsAt" IS NOT NULL
        )),
    ADD CONSTRAINT "Subscription_active_state_check"
        CHECK ("status" <> 'ACTIVE' OR (
            "billingCycle" IS NOT NULL AND "currentPriceUsd" IS NOT NULL
            AND "currentPeriodStart" IS NOT NULL AND "currentPeriodEnd" IS NOT NULL
            AND "billingAnchorAt" IS NOT NULL
        ));

ALTER TABLE "SubscriptionPricing"
    ADD CONSTRAINT "SubscriptionPricing_positive_price_check"
        CHECK ("priceUsd" > 0 AND "priceUsd" <> 'NaN'::numeric);

ALTER TABLE "SubscriptionPayment"
    ADD CONSTRAINT "SubscriptionPayment_positive_values_check"
        CHECK (
            "amountUsd" > 0 AND "amountUsd" <> 'NaN'::numeric
            AND "unitPriceUsd" > 0 AND "unitPriceUsd" <> 'NaN'::numeric
            AND "periodCount" > 0
        ),
    ADD CONSTRAINT "SubscriptionPayment_amount_check"
        CHECK ("amountUsd" = "unitPriceUsd" * "periodCount"),
    ADD CONSTRAINT "SubscriptionPayment_period_dates_check" CHECK ("periodStart" < "periodEnd");

ALTER TABLE "Business"
    ALTER COLUMN "registrationOption" DROP DEFAULT,
    ALTER COLUMN "registrationSource" DROP DEFAULT;

COMMIT;
