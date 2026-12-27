-- One shop item a learner is saving for (docs/08 §7).
ALTER TABLE "User" ADD COLUMN "savingsGoalItemId" TEXT;
CREATE INDEX "User_savingsGoalItemId_idx" ON "User"("savingsGoalItemId");
ALTER TABLE "User" ADD CONSTRAINT "User_savingsGoalItemId_fkey" FOREIGN KEY ("savingsGoalItemId") REFERENCES "Item"("id") ON DELETE SET NULL ON UPDATE CASCADE;
