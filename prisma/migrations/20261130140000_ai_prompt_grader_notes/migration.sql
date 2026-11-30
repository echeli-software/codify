-- Judge-only notes for AI-graded lessons (docs/17): what a good answer
-- contains. Never served to learners, unlike contextText.
ALTER TABLE "AiPrompt" ADD COLUMN IF NOT EXISTS "graderNotes" TEXT;
