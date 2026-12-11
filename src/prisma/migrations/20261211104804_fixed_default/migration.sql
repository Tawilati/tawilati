-- AlterTable
ALTER TABLE "Business" ALTER COLUMN "registrationOption" DROP DEFAULT,
ALTER COLUMN "registrationSource" DROP DEFAULT,
ALTER COLUMN "registrationStatus" SET DEFAULT 'PENDING';
