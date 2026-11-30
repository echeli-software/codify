-- AlterEnum
-- Interactive lesson payloads become translatable (docs/11 §3): exercise
-- starter code + test names, AI-prompt task/context/rubric, scenario graph.
ALTER TYPE "TranslatableEntity" ADD VALUE IF NOT EXISTS 'EXERCISE';
ALTER TYPE "TranslatableEntity" ADD VALUE IF NOT EXISTS 'AI_PROMPT';
ALTER TYPE "TranslatableEntity" ADD VALUE IF NOT EXISTS 'SCENARIO';
