-- Pets 2.0: which entry an event occurrence's goal awarded (set with awardedAt).
ALTER TABLE "PetEventProgress" ADD COLUMN "awardedEntryKey" TEXT;
