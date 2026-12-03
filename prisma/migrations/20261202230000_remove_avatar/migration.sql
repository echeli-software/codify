-- Pets-only identity, Phase 4: the human avatar is gone. Drops the avatar
-- config, the 7 avatar slots and the part items. Dev data only (no real
-- users yet): removed items and everything that points at them are deleted,
-- not migrated.

-- 1. The items to remove: every item in a removed slot, the streak-100 blaze
--    hat, the Brazil frame, and any legacy `part:` / `emoji:` cosmetic (the
--    `emoji:` EMOTEs and the `part:background.*` backgrounds, whose tokens no
--    slot accepts any more).
CREATE TEMP TABLE "_removed_item" AS
SELECT "id" FROM "Item"
WHERE "slot"::text IN ('TOP', 'HAT', 'HAIR', 'GLASSES', 'ACCESSORY', 'HELD', 'BACK')
   OR "slug" IN ('streak-100-blaze-hat', 'frame-green')
   OR "spriteAssetId" LIKE 'part:%'
   OR "spriteAssetId" LIKE 'emoji:%';

DELETE FROM "EquippedItem"
WHERE "slot"::text IN ('TOP', 'HAT', 'HAIR', 'GLASSES', 'ACCESSORY', 'HELD', 'BACK')
   OR "itemId" IN (SELECT "id" FROM "_removed_item");
DELETE FROM "AvatarSlotTombstone"
WHERE "slot"::text IN ('TOP', 'HAT', 'HAIR', 'GLASSES', 'ACCESSORY', 'HELD', 'BACK');
DELETE FROM "UserItem"
WHERE "itemId" IN (SELECT "id" FROM "_removed_item");
DELETE FROM "ContentTranslation"
WHERE "entityType" = 'ITEM'
  AND "entityId" IN (SELECT "id" FROM "_removed_item");
-- PetInstance.accessoryItemId is ON DELETE SET NULL; nothing else to clear.
DELETE FROM "Item" WHERE "id" IN (SELECT "id" FROM "_removed_item");
DROP TABLE "_removed_item";

-- 2. The avatar-era categories. Every item still in one (whatever its slug)
--    moves to its slot's category first: Item.categorySlug is ON DELETE
--    RESTRICT. A target category is created only if something moves into it.
CREATE TEMP TABLE "_removed_category" ("slug" TEXT PRIMARY KEY);
INSERT INTO "_removed_category" ("slug") VALUES
  ('basics'), ('medieval'), ('futuristic'), ('gamer'), ('music'), ('world'),
  ('scifi'), ('brazilian-flair'), ('founding'), ('animals'), ('dev-culture');

CREATE TEMP TABLE "_slot_category" ("slot" TEXT PRIMARY KEY, "slug" TEXT, "name" TEXT, "sortOrder" INTEGER);
INSERT INTO "_slot_category" VALUES
  ('BACKGROUND', 'habitats', 'Habitats', 20),
  ('FRAME', 'frames', 'Frames', 30),
  ('EMOTE', 'tricks', 'Tricks', 40),
  ('PET_ACCESSORY', 'pet-accessories', 'Pet accessories', 50);

INSERT INTO "ItemCategory" ("slug", "name", "sortOrder", "createdAt", "updatedAt")
SELECT sc."slug", sc."name", sc."sortOrder", NOW(), NOW()
FROM "_slot_category" sc
WHERE EXISTS (
  SELECT 1 FROM "Item" i
  WHERE i."slot"::text = sc."slot"
    AND i."categorySlug" IN (SELECT "slug" FROM "_removed_category")
)
ON CONFLICT ("slug") DO NOTHING;

UPDATE "Item" i
SET "categorySlug" = sc."slug"
FROM "_slot_category" sc
WHERE i."slot"::text = sc."slot"
  AND i."categorySlug" IN (SELECT "slug" FROM "_removed_category");

DELETE FROM "ContentTranslation"
WHERE "entityType" = 'ITEM_CATEGORY'
  AND "entityId" IN (SELECT "slug" FROM "_removed_category");
DELETE FROM "ItemCategory"
WHERE "slug" IN (SELECT "slug" FROM "_removed_category");
DROP TABLE "_slot_category";
DROP TABLE "_removed_category";

-- 3. Recreate the enum with the 4 identity/pet slots.
ALTER TYPE "ItemSlot" RENAME TO "ItemSlot_old";
CREATE TYPE "ItemSlot" AS ENUM ('PET_ACCESSORY', 'BACKGROUND', 'FRAME', 'EMOTE');
ALTER TABLE "Item" ALTER COLUMN "slot" TYPE "ItemSlot" USING ("slot"::text::"ItemSlot");
ALTER TABLE "EquippedItem" ALTER COLUMN "slot" TYPE "ItemSlot" USING ("slot"::text::"ItemSlot");
ALTER TABLE "AvatarSlotTombstone" ALTER COLUMN "slot" TYPE "ItemSlot" USING ("slot"::text::"ItemSlot");
DROP TYPE "ItemSlot_old";

-- 4. AvatarSlotTombstone → IdentitySlotTombstone.
ALTER TABLE "AvatarSlotTombstone" RENAME TO "IdentitySlotTombstone";
ALTER TABLE "IdentitySlotTombstone" RENAME CONSTRAINT "AvatarSlotTombstone_pkey" TO "IdentitySlotTombstone_pkey";
ALTER TABLE "IdentitySlotTombstone" RENAME CONSTRAINT "AvatarSlotTombstone_userId_fkey" TO "IdentitySlotTombstone_userId_fkey";

-- 5. The avatar columns.
ALTER TABLE "User" DROP COLUMN "avatarConfig",
DROP COLUMN "avatarUpdatedAt";
ALTER TABLE "UserItem" DROP COLUMN "nickname";
