import { Injectable, Logger, type OnModuleInit } from '@nestjs/common';
import { PET_CATALOG, PET_CATALOG_VERSION } from '@codify/domain';
import { PrismaService } from '../prisma/prisma.service.js';

export interface PetCatalogSyncResult {
  inserted: number;
  updated: number;
  retired: number;
}

/**
 * Mirrors the code catalog (@codify/domain PET_CATALOG) into
 * `PetCatalogEntry` at boot. Code owns rarity, availability, family,
 * eventKey and codexOrder; admins own the `*Override` columns, which are
 * never written here and win at read time. `no` is set on insert only. Keys
 * no longer in code are marked RETIRED (rows are never deleted: users may
 * own them). Inserts skip duplicates, so two instances booting at once do
 * not collide. Idempotent: a second run writes nothing.
 */
@Injectable()
export class PetCatalogSyncService implements OnModuleInit {
  private readonly logger = new Logger(PetCatalogSyncService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit(): Promise<void> {
    try {
      const r = await this.sync();
      this.logger.log(
        `Pet catalog v${PET_CATALOG_VERSION}: ${r.inserted} inserted, ${r.updated} updated, ${r.retired} retired`,
      );
    } catch (err) {
      this.logger.error(
        `Pet catalog sync failed: ${(err as Error).message}`,
        (err as Error).stack,
      );
    }
  }

  async sync(): Promise<PetCatalogSyncResult> {
    const rows = await this.prisma.petCatalogEntry.findMany({
      select: {
        key: true,
        rarity: true,
        availability: true,
        family: true,
        eventKey: true,
        codexOrder: true,
      },
    });
    const byKey = new Map(rows.map((r) => [r.key, r]));
    const codeKeys = new Set(PET_CATALOG.map((e) => e.key));

    const toInsert = PET_CATALOG.filter((e) => !byKey.has(e.key));
    const toUpdate = PET_CATALOG.flatMap((e) => {
      const row = byKey.get(e.key);
      if (!row) return [];
      const want = {
        rarity: e.rarity,
        availability: e.availability,
        family: e.family,
        eventKey: e.event ?? null,
        codexOrder: e.no,
      };
      const drifted =
        row.rarity !== want.rarity ||
        row.availability !== want.availability ||
        row.family !== want.family ||
        row.eventKey !== want.eventKey ||
        row.codexOrder !== want.codexOrder;
      return drifted ? [{ key: e.key, data: want }] : [];
    });
    const toRetire = rows
      .filter((r) => !codeKeys.has(r.key) && r.availability !== 'RETIRED')
      .map((r) => r.key);

    let inserted = 0;
    if (toInsert.length) {
      ({ count: inserted } = await this.prisma.petCatalogEntry.createMany({
        data: toInsert.map((e) => ({
          key: e.key,
          no: e.no,
          rarity: e.rarity,
          availability: e.availability,
          family: e.family,
          eventKey: e.event ?? null,
          codexOrder: e.no,
        })),
        skipDuplicates: true,
      }));
    }
    if (toUpdate.length) {
      await this.prisma.$transaction(
        toUpdate.map((u) =>
          this.prisma.petCatalogEntry.update({
            where: { key: u.key },
            data: u.data,
          }),
        ),
      );
    }
    if (toRetire.length) {
      await this.prisma.petCatalogEntry.updateMany({
        where: { key: { in: toRetire } },
        data: { availability: 'RETIRED' },
      });
    }
    return {
      inserted,
      updated: toUpdate.length,
      retired: toRetire.length,
    };
  }
}
