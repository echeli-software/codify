-- Pets 2.0: PetInstance.accessoryItemId references the worn PET_ACCESSORY item.
-- No backfill (dev data only): clear dangling ids before adding the key.
UPDATE "PetInstance" SET "accessoryItemId" = NULL
WHERE "accessoryItemId" IS NOT NULL
  AND "accessoryItemId" NOT IN (SELECT "id" FROM "Item");

ALTER TABLE "PetInstance" ADD CONSTRAINT "PetInstance_accessoryItemId_fkey" FOREIGN KEY ("accessoryItemId") REFERENCES "Item"("id") ON DELETE SET NULL ON UPDATE CASCADE;
