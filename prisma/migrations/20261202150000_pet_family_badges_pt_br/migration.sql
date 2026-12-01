-- Pet family badges (20261202130000_pet_family_badges) were seeded the
-- pre-English-first way: pt-BR in the Badge columns, English as an en-US
-- ContentTranslation. Since 20261130130000_english_columns the columns are
-- the English source (COLUMN_SOURCE_LOCALE = en-US), so pt-BR users got no
-- pt-BR row (X-Translation-Fallback on /badges) and en-US users read the
-- Portuguese column. Same swap as english_columns, scoped to these badges:
-- the column text becomes the pt-BR row, the column takes the English text,
-- and the en-US row goes. Idempotent: a second run finds no en-US rows.

-- 1. Keep the current (pt-BR) column text as the pt-BR translation.
INSERT INTO "ContentTranslation" ("id", "entityType", "entityId", "locale", "field", "value", "outdated", "createdAt", "updatedAt")
SELECT 'seed-tr-badge-' || b."slug" || '-' || s.field || '-pt-BR', 'BADGE', b."id", 'pt-BR', s.field, s.value, false, NOW(), NOW()
FROM "Badge" b
CROSS JOIN LATERAL (VALUES ('name', b."name"), ('description', b."description")) AS s(field, value)
JOIN "ContentTranslation" en
  ON en."entityType" = 'BADGE' AND en."entityId" = b."id" AND en."field" = s.field AND en."locale" = 'en-US'
WHERE b."slug" LIKE 'pet-family-%' AND s.value IS NOT NULL AND s.value <> ''
ON CONFLICT ("entityType", "entityId", "locale", "field") DO NOTHING;

-- 2. Put the English text in the columns.
UPDATE "Badge" b SET "name" = t."value" FROM "ContentTranslation" t
 WHERE b."slug" LIKE 'pet-family-%' AND t."entityType" = 'BADGE' AND t."entityId" = b."id" AND t."locale" = 'en-US' AND t."field" = 'name';
UPDATE "Badge" b SET "description" = t."value" FROM "ContentTranslation" t
 WHERE b."slug" LIKE 'pet-family-%' AND t."entityType" = 'BADGE' AND t."entityId" = b."id" AND t."locale" = 'en-US' AND t."field" = 'description';

-- 3. English lives in the columns now.
DELETE FROM "ContentTranslation" t USING "Badge" b
 WHERE t."entityType" = 'BADGE' AND t."entityId" = b."id" AND t."locale" = 'en-US' AND b."slug" LIKE 'pet-family-%';
