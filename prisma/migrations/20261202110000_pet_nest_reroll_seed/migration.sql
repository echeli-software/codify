-- Fresh seed for the one nest reroll; PetNest.seed stays the original roll (audit).
ALTER TABLE "PetNest" ADD COLUMN "rerollSeed" TEXT;
