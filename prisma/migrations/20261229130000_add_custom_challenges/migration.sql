-- CreateEnum
CREATE TYPE "ChallengeStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'ARCHIVED');

-- DropIndex
DROP INDEX "ChallengeEntry_userId_createdAt_idx";

-- DropIndex
DROP INDEX "ChallengeEntry_userId_dayNumber_key";

-- AlterTable
ALTER TABLE "ChallengeEntry" ADD COLUMN     "challengeId" TEXT NOT NULL,
ALTER COLUMN "source" SET DEFAULT 'SEED';

-- CreateTable
CREATE TABLE "Challenge" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "startNumber" INTEGER NOT NULL DEFAULT 1,
    "endNumber" INTEGER NOT NULL,
    "status" "ChallengeStatus" NOT NULL DEFAULT 'ACTIVE',
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Challenge_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Challenge_userId_status_idx" ON "Challenge"("userId", "status");

-- CreateIndex
CREATE INDEX "ChallengeEntry_userId_challengeId_idx" ON "ChallengeEntry"("userId", "challengeId");

-- CreateIndex
CREATE UNIQUE INDEX "ChallengeEntry_challengeId_dayNumber_key" ON "ChallengeEntry"("challengeId", "dayNumber");

-- AddForeignKey
ALTER TABLE "Challenge" ADD CONSTRAINT "Challenge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChallengeEntry" ADD CONSTRAINT "ChallengeEntry_challengeId_fkey" FOREIGN KEY ("challengeId") REFERENCES "Challenge"("id") ON DELETE CASCADE ON UPDATE CASCADE;
