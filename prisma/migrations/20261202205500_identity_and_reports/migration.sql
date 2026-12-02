-- Pets-only identity (Task 10): identity colour and user reports.
-- CreateEnum
CREATE TYPE "UserReportReason" AS ENUM ('DISPLAY_NAME', 'PET_NICKNAME', 'OTHER');

-- CreateEnum
CREATE TYPE "UserReportStatus" AS ENUM ('OPEN', 'RESOLVED', 'DISMISSED');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "identityColor" TEXT;

-- CreateTable
CREATE TABLE "UserReport" (
    "id" TEXT NOT NULL DEFAULT uuid_generate_v7(),
    "reporterId" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "reason" "UserReportReason" NOT NULL,
    "displayNameSnapshot" TEXT NOT NULL,
    "petKeySnapshot" TEXT,
    "nicknameSnapshot" TEXT,
    "status" "UserReportStatus" NOT NULL DEFAULT 'OPEN',
    "resolution" TEXT,
    "resolverId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "UserReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UserReport_status_createdAt_idx" ON "UserReport"("status", "createdAt");

-- CreateIndex
CREATE INDEX "UserReport_reporterId_createdAt_idx" ON "UserReport"("reporterId", "createdAt");

-- AddForeignKey
ALTER TABLE "UserReport" ADD CONSTRAINT "UserReport_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserReport" ADD CONSTRAINT "UserReport_targetId_fkey" FOREIGN KEY ("targetId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- At most one OPEN report per (reporter, target, reason); a resolved or
-- dismissed report does not block a new one.
CREATE UNIQUE INDEX "UserReport_open_unique" ON "UserReport"("reporterId", "targetId", "reason") WHERE "status" = 'OPEN';
