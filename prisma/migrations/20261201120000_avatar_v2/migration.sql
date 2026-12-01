-- Avatar 2.0: HELD/BACK slots replace BOTTOM/SHOES; item art becomes
-- `part:<key>`. Dev data only (no real users yet) — rows that no longer fit
-- are deleted rather than migrated.

-- 1. Items in the removed slots, with everything that points at them.
DELETE FROM "EquippedItem"
WHERE "slot" IN ('BOTTOM', 'SHOES')
   OR "itemId" IN (SELECT "id" FROM "Item" WHERE "slot" IN ('BOTTOM', 'SHOES'));
DELETE FROM "AvatarSlotTombstone" WHERE "slot" IN ('BOTTOM', 'SHOES');
DELETE FROM "UserItem"
WHERE "itemId" IN (SELECT "id" FROM "Item" WHERE "slot" IN ('BOTTOM', 'SHOES'));
DELETE FROM "ContentTranslation"
WHERE "entityType" = 'ITEM'
  AND "entityId" IN (SELECT "id" FROM "Item" WHERE "slot" IN ('BOTTOM', 'SHOES'));
DELETE FROM "Item" WHERE "slot" IN ('BOTTOM', 'SHOES');

-- 2. Placeholder-art items (emoji:/color:) outside PET — they have no part
--    art. The streak rewards stay: the flame frame's `color:` is still a
--    valid FRAME sprite and the blaze hat is re-pointed below.
CREATE TEMP TABLE "_avatar_v2_dropped" AS
SELECT "id" FROM "Item"
WHERE "slot" <> 'PET'
  AND ("spriteAssetId" LIKE 'emoji:%' OR "spriteAssetId" LIKE 'color:%')
  AND "slug" NOT IN ('streak-30-flame-frame', 'streak-100-blaze-hat');
DELETE FROM "EquippedItem" WHERE "itemId" IN (SELECT "id" FROM "_avatar_v2_dropped");
DELETE FROM "UserItem" WHERE "itemId" IN (SELECT "id" FROM "_avatar_v2_dropped");
DELETE FROM "ContentTranslation"
WHERE "entityType" = 'ITEM' AND "entityId" IN (SELECT "id" FROM "_avatar_v2_dropped");
DELETE FROM "Item" WHERE "id" IN (SELECT "id" FROM "_avatar_v2_dropped");
DROP TABLE "_avatar_v2_dropped";

-- 3. The streak-100 reward gets its part art.
UPDATE "Item" SET "spriteAssetId" = 'part:hat.blaze' WHERE "slug" = 'streak-100-blaze-hat';

-- 4. Recreate the enum without BOTTOM/SHOES and with HELD/BACK.
ALTER TYPE "ItemSlot" RENAME TO "ItemSlot_old";
CREATE TYPE "ItemSlot" AS ENUM ('PET', 'BACKGROUND', 'TOP', 'HAT', 'HAIR', 'GLASSES', 'ACCESSORY', 'FRAME', 'EMOTE', 'HELD', 'BACK');
ALTER TABLE "Item" ALTER COLUMN "slot" TYPE "ItemSlot" USING ("slot"::text::"ItemSlot");
ALTER TABLE "EquippedItem" ALTER COLUMN "slot" TYPE "ItemSlot" USING ("slot"::text::"ItemSlot");
ALTER TABLE "AvatarSlotTombstone" ALTER COLUMN "slot" TYPE "ItemSlot" USING ("slot"::text::"ItemSlot");
DROP TYPE "ItemSlot_old";

-- 5. Avatar configs are re-created against the Adventurer head.
UPDATE "User" SET "avatarConfig" = NULL, "avatarUpdatedAt" = NULL;
