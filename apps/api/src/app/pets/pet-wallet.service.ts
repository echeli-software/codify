import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { GamificationConfigService } from '../gamification/gamification-config.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { PetWalletView } from './pets.dto.js';

type Tx = Prisma.TransactionClient;

/** The wallet columns the nest and grant flows read. */
export interface LockedPetWallet {
  userId: string;
  invites: number;
  treats: number;
  nestsSinceRarePlus: number;
  starterNestUsed: boolean;
  /** League tiers already promoted into (first promotion grants a treat). */
  promotedTiers: string[];
  /** Courses completed for the first time (every 3rd grants a treat). */
  coursesCompleted: number;
}

const EMPTY = {
  invites: 0,
  treats: 0,
  nestsSinceRarePlus: 0,
  starterNestUsed: false,
  promotedTiers: [] as string[],
  coursesCompleted: 0,
};

/**
 * The per-user `PetWallet` row: invites, treats, the pity counter, the
 * starter-nest flag and the grant counters. Created lazily — read paths
 * never write it; the first nest action or grant inserts it.
 */
@Injectable()
export class PetWalletService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: GamificationConfigService,
  ) {}

  /**
   * Inside `tx`: create the wallet row if absent (INSERT … ON CONFLICT DO
   * NOTHING, safe under concurrency), then lock it with `SELECT … FOR UPDATE`
   * so wallet-changing nest actions for one user run one at a time.
   */
  async lock(tx: Tx, userId: string): Promise<LockedPetWallet> {
    await tx.petWallet.createMany({ data: [{ userId }], skipDuplicates: true });
    const rows = await tx.$queryRaw<LockedPetWallet[]>`
      SELECT "userId", "invites", "treats", "nestsSinceRarePlus", "starterNestUsed",
             "promotedTiers", "coursesCompleted"
      FROM "PetWallet" WHERE "userId" = ${userId} FOR UPDATE`;
    if (!rows[0]) throw new Error(`PetWallet row missing for ${userId}`);
    return rows[0];
  }

  /** Read-only snapshot (no row created); zeros when the user has none yet. */
  async snapshot(userId: string): Promise<LockedPetWallet> {
    const w = await this.prisma.petWallet.findUnique({ where: { userId } });
    return w
      ? {
          userId,
          invites: w.invites,
          treats: w.treats,
          nestsSinceRarePlus: w.nestsSinceRarePlus,
          starterNestUsed: w.starterNestUsed,
          promotedTiers: [...w.promotedTiers],
          coursesCompleted: w.coursesCompleted,
        }
      : { userId, ...EMPTY, promotedTiers: [] };
  }

  async view(wallet: LockedPetWallet): Promise<PetWalletView> {
    const cfg = await this.config.getMany([
      'pets.maxInvites',
      'pets.maxTreats',
    ]);
    return {
      invites: wallet.invites,
      treats: wallet.treats,
      maxInvites: cfg['pets.maxInvites'],
      maxTreats: cfg['pets.maxTreats'],
    };
  }
}
