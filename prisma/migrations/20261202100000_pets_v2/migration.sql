-- Pets 2.0: collectible pets replace the PET avatar slot. The catalog lives
-- in code (@codify/domain PET_CATALOG) and is mirrored into PetCatalogEntry
-- by the API at boot. Dev data only (no real users yet) — legacy pet rows
-- are deleted, not migrated.

-- 1. PET items (shop pets, the starter kitten, the streak-365 phoenix) with
--    everything that points at them.
DELETE FROM "EquippedItem"
WHERE "slot" = 'PET'
   OR "itemId" IN (SELECT "id" FROM "Item" WHERE "slot" = 'PET');
DELETE FROM "AvatarSlotTombstone" WHERE "slot" = 'PET';
DELETE FROM "UserItem"
WHERE "itemId" IN (SELECT "id" FROM "Item" WHERE "slot" = 'PET');
DELETE FROM "ContentTranslation"
WHERE "entityType" = 'ITEM'
  AND "entityId" IN (SELECT "id" FROM "Item" WHERE "slot" = 'PET');
DELETE FROM "Item" WHERE "slot" = 'PET';

-- 2. Recreate the enum: PET → PET_ACCESSORY (worn by the pet, not the avatar).
ALTER TYPE "ItemSlot" RENAME TO "ItemSlot_old";
CREATE TYPE "ItemSlot" AS ENUM ('PET_ACCESSORY', 'BACKGROUND', 'TOP', 'HAT', 'HAIR', 'GLASSES', 'ACCESSORY', 'FRAME', 'EMOTE', 'HELD', 'BACK');
ALTER TABLE "Item" ALTER COLUMN "slot" TYPE "ItemSlot" USING ("slot"::text::"ItemSlot");
ALTER TABLE "EquippedItem" ALTER COLUMN "slot" TYPE "ItemSlot" USING ("slot"::text::"ItemSlot");
ALTER TABLE "AvatarSlotTombstone" ALTER COLUMN "slot" TYPE "ItemSlot" USING ("slot"::text::"ItemSlot");
DROP TYPE "ItemSlot_old";

-- 3. The onboarding pet name is replaced by PetInstance.nickname.
ALTER TABLE "User" DROP COLUMN "petName",
ADD COLUMN     "activePetId" TEXT;

-- 4. Pets 2.0 tables.
CREATE TYPE "PetRarity" AS ENUM ('COMMON', 'UNCOMMON', 'RARE', 'LEGENDARY');
CREATE TYPE "PetAvailability" AS ENUM ('NEST', 'TREAT_ONLY', 'EVENT', 'RETIRED');
CREATE TYPE "PetSource" AS ENUM ('STARTER_NEST', 'NEST', 'EVENT', 'ADMIN_GRANT');
CREATE TYPE "PetNestStatus" AS ENUM ('OPEN', 'RESOLVED');

CREATE TABLE "PetCatalogEntry" (
    "key" TEXT NOT NULL,
    "no" INTEGER NOT NULL,
    "rarity" "PetRarity" NOT NULL,
    "availability" "PetAvailability" NOT NULL,
    "family" TEXT NOT NULL,
    "eventKey" TEXT,
    "codexOrder" INTEGER NOT NULL,
    "releasedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "availabilityOverride" "PetAvailability",
    "codexOrderOverride" INTEGER,

    CONSTRAINT "PetCatalogEntry_pkey" PRIMARY KEY ("key")
);

CREATE TABLE "PetInstance" (
    "id" TEXT NOT NULL DEFAULT uuid_generate_v7(),
    "userId" TEXT NOT NULL,
    "entryKey" TEXT NOT NULL,
    "nickname" TEXT,
    "adoptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "source" "PetSource" NOT NULL,
    "xp" INTEGER NOT NULL DEFAULT 0,
    "accessoryItemId" TEXT,

    CONSTRAINT "PetInstance_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PetWallet" (
    "userId" TEXT NOT NULL,
    "invites" INTEGER NOT NULL DEFAULT 0,
    "treats" INTEGER NOT NULL DEFAULT 0,
    "nestsSinceRarePlus" INTEGER NOT NULL DEFAULT 0,
    "promotedTiers" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "coursesCompleted" INTEGER NOT NULL DEFAULT 0,
    "starterNestUsed" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PetWallet_pkey" PRIMARY KEY ("userId")
);

CREATE TABLE "PetNest" (
    "id" TEXT NOT NULL DEFAULT uuid_generate_v7(),
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "candidates" TEXT[],
    "rerollUsed" BOOLEAN NOT NULL DEFAULT false,
    "status" "PetNestStatus" NOT NULL DEFAULT 'OPEN',
    "seed" TEXT NOT NULL,
    "dropTableVersion" INTEGER NOT NULL,
    "chosenKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),

    CONSTRAINT "PetNest_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "PetEvent" (
    "key" TEXT NOT NULL,
    "entryKeys" TEXT[],
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "goalLessons" INTEGER NOT NULL DEFAULT 5,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "PetEvent_pkey" PRIMARY KEY ("key")
);

CREATE TABLE "PetEventProgress" (
    "userId" TEXT NOT NULL,
    "eventKey" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "lessons" INTEGER NOT NULL DEFAULT 0,
    "awardedAt" TIMESTAMP(3),

    CONSTRAINT "PetEventProgress_pkey" PRIMARY KEY ("userId","eventKey","year")
);

CREATE UNIQUE INDEX "PetCatalogEntry_no_key" ON "PetCatalogEntry"("no");
CREATE INDEX "PetInstance_userId_idx" ON "PetInstance"("userId");
CREATE UNIQUE INDEX "PetInstance_userId_entryKey_key" ON "PetInstance"("userId", "entryKey");
CREATE INDEX "PetNest_userId_status_idx" ON "PetNest"("userId", "status");
CREATE UNIQUE INDEX "User_activePetId_key" ON "User"("activePetId");

ALTER TABLE "User" ADD CONSTRAINT "User_activePetId_fkey" FOREIGN KEY ("activePetId") REFERENCES "PetInstance"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PetInstance" ADD CONSTRAINT "PetInstance_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PetInstance" ADD CONSTRAINT "PetInstance_entryKey_fkey" FOREIGN KEY ("entryKey") REFERENCES "PetCatalogEntry"("key") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PetWallet" ADD CONSTRAINT "PetWallet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PetNest" ADD CONSTRAINT "PetNest_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PetEventProgress" ADD CONSTRAINT "PetEventProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- 5. One OPEN nest per user. Partial index — not expressible in Prisma, so it
--    lives only here (see the PetNest comment in schema.prisma).
CREATE UNIQUE INDEX "PetNest_one_open" ON "PetNest"("userId") WHERE "status" = 'OPEN';

-- 6. The next occurrence of each seasonal event (from 2026-12), as UTC
--    half-open windows [startsAt, endsAt): endsAt is the day after the last
--    event day. entryKeys: the species entry, then the monstro entry, that
--    carry the event key in PET_CATALOG.
INSERT INTO "PetEvent" ("key", "entryKeys", "startsAt", "endsAt") VALUES
  ('gorro',    ARRAY['gato.event.gorro', 'monstro.fimi'],         '2026-12-18T00:00:00Z', '2026-12-27T00:00:00Z'),
  ('cartola',  ARRAY['polvo.event.cartola', 'monstro.taback'],    '2026-12-30T00:00:00Z', '2027-01-07T00:00:00Z'),
  ('carnaval', ARRAY['sapo.event.carnaval', 'monstro.xubo'],      '2027-02-05T00:00:00Z', '2027-02-12T00:00:00Z'),
  ('folhas',   ARRAY['capivara.event.folhas', 'monstro.mene'],    '2027-04-19T00:00:00Z', '2027-04-26T00:00:00Z'),
  ('fone',     ARRAY['pato.event.fone', 'monstro.paba'],          '2027-09-10T00:00:00Z', '2027-09-17T00:00:00Z'),
  ('bruxa',    ARRAY['morcego.event.bruxa', 'monstro.loka'],      '2027-10-25T00:00:00Z', '2027-11-02T00:00:00Z');
