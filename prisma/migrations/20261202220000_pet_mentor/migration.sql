-- Pets-only identity (Task 19): optional growth target for XP beyond adult.
-- AlterTable
ALTER TABLE "User" ADD COLUMN     "mentoredPetId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_mentoredPetId_key" ON "User"("mentoredPetId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_mentoredPetId_fkey" FOREIGN KEY ("mentoredPetId") REFERENCES "PetInstance"("id") ON DELETE SET NULL ON UPDATE CASCADE;
