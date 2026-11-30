-- English first (docs/11 §3): the text columns of column-sourced entities
-- (categories, plans, badges, items, item categories, quests) now hold
-- English, and every other language is a ContentTranslation row.
--
-- Until now the columns held pt-BR with English as an en-US translation.
-- For every field that has an en-US translation this swaps the two: the
-- column text becomes a pt-BR translation, the column takes the English
-- text, and the en-US row is removed. A field with no en-US translation is
-- left as it is (its column text is then treated as English until someone
-- edits it). Idempotent: a second run finds no en-US rows to swap.

-- 1. Keep the current column text as the pt-BR translation. When the
--    en-US row was outdated (the pt-BR column was edited after it was
--    translated), the English that becomes the source is stale: the new
--    pt-BR row is marked outdated so the pair shows up for review in the
--    translations workspace instead of silently swapping.
INSERT INTO "ContentTranslation" ("id", "entityType", "entityId", "locale", "field", "value", "outdated", "createdAt", "updatedAt")
SELECT 'swap-' || md5(s.entity_type || ':' || s.entity_id || ':' || s.field), s.entity_type::"TranslatableEntity", s.entity_id, 'pt-BR', s.field, s.value, en."outdated", NOW(), NOW()
FROM (
  SELECT 'CATEGORY' AS entity_type, "id" AS entity_id, 'name' AS field, "name" AS value FROM "Category"
  UNION ALL SELECT 'CATEGORY', "id", 'description', "description" FROM "Category"
  UNION ALL SELECT 'PLAN', "id", 'name', "name" FROM "Plan"
  UNION ALL SELECT 'PLAN', "id", 'description', "description" FROM "Plan"
  UNION ALL SELECT 'PLAN', "id", 'tagline', "tagline" FROM "Plan"
  UNION ALL SELECT 'BADGE', "id", 'name', "name" FROM "Badge"
  UNION ALL SELECT 'BADGE', "id", 'description', "description" FROM "Badge"
  UNION ALL SELECT 'ITEM', "id", 'name', "name" FROM "Item"
  UNION ALL SELECT 'ITEM', "id", 'description', "description" FROM "Item"
  UNION ALL SELECT 'ITEM_CATEGORY', "slug", 'name', "name" FROM "ItemCategory"
  UNION ALL SELECT 'QUEST', "id", 'title', "title" FROM "QuestTemplate"
) AS s
JOIN "ContentTranslation" en
  ON en."entityType" = s.entity_type::"TranslatableEntity"
 AND en."entityId" = s.entity_id
 AND en."field" = s.field
 AND en."locale" = 'en-US'
WHERE s.value IS NOT NULL AND s.value <> ''
ON CONFLICT ("entityType", "entityId", "locale", "field") DO NOTHING;

-- 2. Put the English text in the columns.
UPDATE "Category" c SET "name" = t."value" FROM "ContentTranslation" t
 WHERE t."entityType" = 'CATEGORY' AND t."entityId" = c."id" AND t."locale" = 'en-US' AND t."field" = 'name';
UPDATE "Category" c SET "description" = t."value" FROM "ContentTranslation" t
 WHERE t."entityType" = 'CATEGORY' AND t."entityId" = c."id" AND t."locale" = 'en-US' AND t."field" = 'description';
UPDATE "Plan" p SET "name" = t."value" FROM "ContentTranslation" t
 WHERE t."entityType" = 'PLAN' AND t."entityId" = p."id" AND t."locale" = 'en-US' AND t."field" = 'name';
UPDATE "Plan" p SET "description" = t."value" FROM "ContentTranslation" t
 WHERE t."entityType" = 'PLAN' AND t."entityId" = p."id" AND t."locale" = 'en-US' AND t."field" = 'description';
UPDATE "Plan" p SET "tagline" = t."value" FROM "ContentTranslation" t
 WHERE t."entityType" = 'PLAN' AND t."entityId" = p."id" AND t."locale" = 'en-US' AND t."field" = 'tagline';
UPDATE "Badge" b SET "name" = t."value" FROM "ContentTranslation" t
 WHERE t."entityType" = 'BADGE' AND t."entityId" = b."id" AND t."locale" = 'en-US' AND t."field" = 'name';
UPDATE "Badge" b SET "description" = t."value" FROM "ContentTranslation" t
 WHERE t."entityType" = 'BADGE' AND t."entityId" = b."id" AND t."locale" = 'en-US' AND t."field" = 'description';
UPDATE "Item" i SET "name" = t."value" FROM "ContentTranslation" t
 WHERE t."entityType" = 'ITEM' AND t."entityId" = i."id" AND t."locale" = 'en-US' AND t."field" = 'name';
UPDATE "Item" i SET "description" = t."value" FROM "ContentTranslation" t
 WHERE t."entityType" = 'ITEM' AND t."entityId" = i."id" AND t."locale" = 'en-US' AND t."field" = 'description';
UPDATE "ItemCategory" c SET "name" = t."value" FROM "ContentTranslation" t
 WHERE t."entityType" = 'ITEM_CATEGORY' AND t."entityId" = c."slug" AND t."locale" = 'en-US' AND t."field" = 'name';
UPDATE "QuestTemplate" q SET "title" = t."value" FROM "ContentTranslation" t
 WHERE t."entityType" = 'QUEST' AND t."entityId" = q."id" AND t."locale" = 'en-US' AND t."field" = 'title';

-- 3. English lives in the columns now.
DELETE FROM "ContentTranslation"
 WHERE "locale" = 'en-US'
   AND "entityType" IN ('CATEGORY', 'PLAN', 'BADGE', 'ITEM', 'ITEM_CATEGORY', 'QUEST');
