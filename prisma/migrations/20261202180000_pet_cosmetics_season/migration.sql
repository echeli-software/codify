-- Pets-only identity: seasonal habitats, new categories, the ember habitat.
ALTER TABLE "Item" ADD COLUMN "seasonEventKey" TEXT;

INSERT INTO "ItemCategory" ("slug", "name", "sortOrder", "createdAt", "updatedAt")
VALUES
  ('habitats', 'Habitats', 20, NOW(), NOW()),
  ('frames',   'Molduras', 30, NOW(), NOW()),
  ('tricks',   'Truques',  40, NOW(), NOW())
ON CONFLICT ("slug") DO NOTHING;

-- Frames already in the catalog move to the new category (the seed skips 409s
-- and never updates existing rows).
UPDATE "Item" SET "categorySlug" = 'frames'
WHERE "slug" IN ('frame-gold', 'frame-wood', 'frame-neon', 'frame-legendary', 'founding-frame');

-- Never sold: granted by the 100-day streak milestone (like the other
-- streak-rewards items), inactive so the shop never lists it.
INSERT INTO "Item" ("id", "slug", "name", "description", "slot", "categorySlug", "rarity", "costCoins", "requiredLevel", "isPremiumOnly", "isLimitedDrop", "spriteAssetId", "isActive", "createdAt", "updatedAt")
VALUES
  ('seed-item-streak-100-ember', 'streak-100-ember-habitat', 'Vale das Brasas', 'Exclusivo: ofensiva de 100 dias.', 'BACKGROUND', 'streak-rewards', 'LEGENDARY', 0, 1, false, false, 'habitat:ember-valley', false, NOW(), NOW())
ON CONFLICT DO NOTHING;

INSERT INTO "ContentTranslation" ("id", "entityType", "entityId", "locale", "field", "value", "outdated", "createdAt", "updatedAt")
SELECT 'seed-tr-item-streak-100-ember-' || t.field, 'ITEM', x.id, 'en-US', t.field, t.value, false, NOW(), NOW()
FROM (VALUES
  ('name', 'Ember Valley'),
  ('description', 'Exclusive: 100-day streak.')
) AS t(field, value)
JOIN "Item" x ON x."slug" = 'streak-100-ember-habitat'
WHERE NOT EXISTS (
  SELECT 1 FROM "ContentTranslation" c
  WHERE c."entityType" = 'ITEM' AND c."entityId" = x.id AND c."locale" = 'en-US' AND c."field" = t.field
)
ON CONFLICT ("id") DO NOTHING;

INSERT INTO "ContentTranslation" ("id", "entityType", "entityId", "locale", "field", "value", "outdated", "createdAt", "updatedAt")
VALUES
  ('seed-tr-item-category-habitats', 'ITEM_CATEGORY', 'habitats', 'en-US', 'name', 'Habitats', false, NOW(), NOW()),
  ('seed-tr-item-category-frames',   'ITEM_CATEGORY', 'frames',   'en-US', 'name', 'Frames',   false, NOW(), NOW()),
  ('seed-tr-item-category-tricks',   'ITEM_CATEGORY', 'tricks',   'en-US', 'name', 'Tricks',   false, NOW(), NOW())
ON CONFLICT DO NOTHING;
