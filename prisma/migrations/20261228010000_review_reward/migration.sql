-- Passed spaced-repetition reviews pay XP (docs/07 §2).
ALTER TYPE "XpSource" ADD VALUE 'REVIEW';
ALTER TYPE "CoinSource" ADD VALUE 'REVIEW';
