-- Pets 2.0: index the PetInstance → Item key (SET NULL on item delete scans it).
CREATE INDEX "PetInstance_accessoryItemId_idx" ON "PetInstance"("accessoryItemId");
