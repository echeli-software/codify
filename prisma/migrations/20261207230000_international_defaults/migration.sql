-- International first (docs/15 Phase 16): a new account is in English and
-- on UTC until the sign-up request or the device says otherwise, and a new
-- course is written in English. Existing rows keep their values.
ALTER TABLE "User" ALTER COLUMN "locale" SET DEFAULT 'en-US';
ALTER TABLE "User" ALTER COLUMN "timezone" SET DEFAULT 'UTC';
ALTER TABLE "Course" ALTER COLUMN "sourceLocale" SET DEFAULT 'en-US';
