-- Pets 2.0: one badge per pet family, unlocked when a student owns every
-- (non-retired) entry of that family — by adoption or an event award
-- (PetFamilyBadgesService → BadgesService.unlockBySlug). The rule
-- `{"any":[]}` never matches, so the rule evaluator never awards them.
-- Source text pt-BR (Badge.name/description), en-US as ContentTranslation,
-- like 20261108120000_gamification_defaults.

INSERT INTO "Badge" ("id", "slug", "name", "description", "iconName", "rule", "xpReward", "coinReward", "isHidden", "isActive", "createdAt", "updatedAt")
VALUES
  ('seed-badge-pet-family-world', 'pet-family-world', 'Família Ao redor do mundo completa', 'Adotou todos os pets da família Ao redor do mundo.', 'paw',
   '{"any":[]}', 0, 0, false, true, NOW(), NOW()),
  ('seed-badge-pet-family-jungle', 'pet-family-jungle', 'Família Selva completa', 'Adotou todos os pets da família Selva.', 'paw',
   '{"any":[]}', 0, 0, false, true, NOW(), NOW()),
  ('seed-badge-pet-family-night', 'pet-family-night', 'Família Noturnos completa', 'Adotou todos os pets da família Noturnos.', 'paw',
   '{"any":[]}', 0, 0, false, true, NOW(), NOW()),
  ('seed-badge-pet-family-dev', 'pet-family-dev', 'Família Dev completa', 'Adotou todos os pets da família Dev.', 'paw',
   '{"any":[]}', 0, 0, false, true, NOW(), NOW()),
  ('seed-badge-pet-family-water', 'pet-family-water', 'Família Oceano completa', 'Adotou todos os pets da família Oceano.', 'paw',
   '{"any":[]}', 0, 0, false, true, NOW(), NOW()),
  ('seed-badge-pet-family-home', 'pet-family-home', 'Família Lar completa', 'Adotou todos os pets da família Lar.', 'paw',
   '{"any":[]}', 0, 0, false, true, NOW(), NOW()),
  ('seed-badge-pet-family-fantasy', 'pet-family-fantasy', 'Família Fantasia completa', 'Adotou todos os pets da família Fantasia.', 'paw',
   '{"any":[]}', 0, 0, false, true, NOW(), NOW()),
  ('seed-badge-pet-family-fire', 'pet-family-fire', 'Família Fogo completa', 'Adotou todos os pets da família Fogo.', 'paw',
   '{"any":[]}', 0, 0, false, true, NOW(), NOW()),
  ('seed-badge-pet-family-aqua', 'pet-family-aqua', 'Família Água completa', 'Adotou todos os pets da família Água.', 'paw',
   '{"any":[]}', 0, 0, false, true, NOW(), NOW()),
  ('seed-badge-pet-family-forest', 'pet-family-forest', 'Família Floresta completa', 'Adotou todos os pets da família Floresta.', 'paw',
   '{"any":[]}', 0, 0, false, true, NOW(), NOW()),
  ('seed-badge-pet-family-sweets', 'pet-family-sweets', 'Família Doces completa', 'Adotou todos os pets da família Doces.', 'paw',
   '{"any":[]}', 0, 0, false, true, NOW(), NOW()),
  ('seed-badge-pet-family-shadow', 'pet-family-shadow', 'Família Sombra completa', 'Adotou todos os pets da família Sombra.', 'paw',
   '{"any":[]}', 0, 0, false, true, NOW(), NOW()),
  ('seed-badge-pet-family-cosmic', 'pet-family-cosmic', 'Família Cósmicos completa', 'Adotou todos os pets da família Cósmicos.', 'paw',
   '{"any":[]}', 0, 0, false, true, NOW(), NOW()),
  ('seed-badge-pet-family-events', 'pet-family-events', 'Família Eventos completa', 'Adotou todos os pets da família Eventos.', 'paw',
   '{"any":[]}', 0, 0, false, true, NOW(), NOW())
ON CONFLICT DO NOTHING;

INSERT INTO "ContentTranslation" ("id", "entityType", "entityId", "locale", "field", "value", "outdated", "createdAt", "updatedAt")
SELECT 'seed-tr-badge-' || b.slug || '-' || b.field, 'BADGE', x.id, 'en-US', b.field, b.value, false, NOW(), NOW()
FROM (VALUES
  ('pet-family-world', 'name', 'Around the World family complete'),
  ('pet-family-world', 'description', 'Adopted every pet in the Around the World family.'),
  ('pet-family-jungle', 'name', 'Jungle family complete'),
  ('pet-family-jungle', 'description', 'Adopted every pet in the Jungle family.'),
  ('pet-family-night', 'name', 'Night Owls family complete'),
  ('pet-family-night', 'description', 'Adopted every pet in the Night Owls family.'),
  ('pet-family-dev', 'name', 'Dev family complete'),
  ('pet-family-dev', 'description', 'Adopted every pet in the Dev family.'),
  ('pet-family-water', 'name', 'Ocean family complete'),
  ('pet-family-water', 'description', 'Adopted every pet in the Ocean family.'),
  ('pet-family-home', 'name', 'Home family complete'),
  ('pet-family-home', 'description', 'Adopted every pet in the Home family.'),
  ('pet-family-fantasy', 'name', 'Fantasy family complete'),
  ('pet-family-fantasy', 'description', 'Adopted every pet in the Fantasy family.'),
  ('pet-family-fire', 'name', 'Fire family complete'),
  ('pet-family-fire', 'description', 'Adopted every pet in the Fire family.'),
  ('pet-family-aqua', 'name', 'Water family complete'),
  ('pet-family-aqua', 'description', 'Adopted every pet in the Water family.'),
  ('pet-family-forest', 'name', 'Forest family complete'),
  ('pet-family-forest', 'description', 'Adopted every pet in the Forest family.'),
  ('pet-family-sweets', 'name', 'Sweets family complete'),
  ('pet-family-sweets', 'description', 'Adopted every pet in the Sweets family.'),
  ('pet-family-shadow', 'name', 'Shadow family complete'),
  ('pet-family-shadow', 'description', 'Adopted every pet in the Shadow family.'),
  ('pet-family-cosmic', 'name', 'Cosmic family complete'),
  ('pet-family-cosmic', 'description', 'Adopted every pet in the Cosmic family.'),
  ('pet-family-events', 'name', 'Events family complete'),
  ('pet-family-events', 'description', 'Adopted every pet in the Events family.')
) AS b(slug, field, value)
JOIN "Badge" x ON x."slug" = b.slug
ON CONFLICT DO NOTHING;
