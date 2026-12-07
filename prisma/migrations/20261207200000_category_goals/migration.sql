-- Onboarding goals a category serves (docs/05 Onboarding "track picker"):
-- career | newTech | ai | softSkills. Empty = matched by keywords only.
ALTER TABLE "Category" ADD COLUMN "goals" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
