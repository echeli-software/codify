import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  PET_CATALOG_VERSION,
  PET_FAMILY_ORDER,
  localDateKey,
  pickGrowthTarget,
  petEntry,
  type PetEventKey,
  type PetFamily,
} from '@codify/domain';
import { GamificationConfigService } from '../gamification/gamification-config.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { NestsService } from './nests.service.js';
import { PetWalletService } from './pet-wallet.service.js';
import {
  cleanPetName,
  effectiveAvailability,
  PET_INSTANCE_INCLUDE,
  toPetView,
  type PetInstanceRow,
} from './pet-views.js';
import type {
  PetCatalogEntryView,
  PetCatalogResponse,
  PetMood,
  PetView,
  PetsOverview,
  SetActivePetResponse,
} from './pets.dto.js';

const DEFAULT_TZ = 'America/Sao_Paulo';

const notOwned = () =>
  new NotFoundException({
    code: 'pets.not_owned',
    message: 'You do not have this pet',
  });

/** The student's pet collection: overview, codex catalog, active pet, names. */
@Injectable()
export class PetsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: GamificationConfigService,
    private readonly wallets: PetWalletService,
    private readonly nests: NestsService,
  ) {}

  /** GET /pets. */
  async overview(userId: string, now = new Date()): Promise<PetsOverview> {
    const [user, instances, wallet, cfg, lessons, catalog, openNest, mood] =
      await Promise.all([
        this.prisma.user.findUnique({
          where: { id: userId },
          select: { activePetId: true, mentoredPetId: true },
        }),
        this.prisma.petInstance.findMany({
          where: { userId },
          include: PET_INSTANCE_INCLUDE,
        }),
        this.wallets.snapshot(userId),
        this.config.getMany([
          'pets.stageXp',
          'pets.odds.invite',
          'pets.odds.treat',
          'pets.pityThreshold',
        ]),
        this.prisma.progress.count({ where: { userId } }),
        this.catalog(userId),
        this.nests.current(userId),
        this.mood(userId, now),
      ]);

    const stageXp = cfg['pets.stageXp'];
    const views = new Map<string, PetView>();
    for (const i of instances) {
      const v = toPetView(i, stageXp);
      if (v) views.set(i.id, v);
    }
    const owned = [...views.values()].sort((a, b) =>
      a.adoptedAt.localeCompare(b.adoptedAt),
    );
    const active = (user?.activePetId && views.get(user.activePetId)) || null;

    // A mentored pet that has since grown up is no longer mentored.
    const mentoredPet = instances.find((i) => i.id === user?.mentoredPetId);
    const mentored =
      mentoredPet && mentoredPet.xp < stageXp.adult
        ? mentoredPet.entryKey
        : null;
    const asGrowth = instances.map((i) => ({
      id: i.id,
      xp: i.xp,
      adoptedAt: i.adoptedAt,
    }));
    const { targetId } = pickGrowthTarget({
      active: asGrowth.find((p) => p.id === user?.activePetId) ?? null,
      owned: asGrowth,
      mentoredId: user?.mentoredPetId ?? null,
      adultXp: stageXp.adult,
    });
    const growingKey =
      instances.find((i) => i.id === targetId)?.entryKey ?? null;

    const families = PET_FAMILY_ORDER.map((family) => {
      const inFamily = catalog.entries.filter((e) => e.family === family);
      return {
        family,
        total: inFamily.length,
        owned: inFamily.filter((e) => e.owned).length,
      };
    }).filter((f) => f.total > 0);

    return {
      active,
      owned,
      wallet: await this.wallets.view(wallet),
      codex: {
        total: catalog.entries.length,
        owned: catalog.entries.filter((e) => e.owned).length,
        families,
      },
      starter: {
        eligible: !wallet.starterNestUsed && lessons > 0,
        used: wallet.starterNestUsed,
      },
      openNest,
      mood,
      mentoredKey: mentored,
      growingKey,
      stageXp,
      odds: { invite: cfg['pets.odds.invite'], treat: cfg['pets.odds.treat'] },
      pityThreshold: cfg['pets.pityThreshold'],
    };
  }

  /**
   * GET /pets/catalog: every entry the codex shows — not RETIRED (effective
   * availability), unless owned — in effective codex order. Art and names
   * are included for unowned entries too; silhouettes are a UI rule.
   */
  async catalog(userId: string): Promise<PetCatalogResponse> {
    const [rows, ownedRows] = await Promise.all([
      this.prisma.petCatalogEntry.findMany(),
      this.prisma.petInstance.findMany({
        where: { userId },
        select: { entryKey: true },
      }),
    ]);
    const owned = new Set(ownedRows.map((r) => r.entryKey));
    const entries: PetCatalogEntryView[] = [];
    for (const r of rows) {
      const def = petEntry(r.key);
      const availability = effectiveAvailability(r);
      if (!def || (availability === 'RETIRED' && !owned.has(r.key))) continue;
      entries.push({
        key: r.key,
        no: r.no,
        rarity: def.rarity,
        availability,
        family: r.family as PetFamily,
        ...(r.eventKey ? { event: r.eventKey as PetEventKey } : {}),
        names: def.names,
        art: def.art,
        codexOrder: r.codexOrderOverride ?? r.codexOrder,
        releasedAt: r.releasedAt.toISOString(),
        owned: owned.has(r.key),
      });
    }
    entries.sort((a, b) => a.codexOrder - b.codexOrder || a.no - b.no);
    return { version: PET_CATALOG_VERSION, entries };
  }

  /** PUT /pets/:key/active. */
  async setActive(userId: string, key: string): Promise<SetActivePetResponse> {
    const instance = await this.findOwned(userId, key);
    await this.prisma.user.update({
      where: { id: userId },
      data: { activePetId: instance.id },
    });
    return { active: await this.view(instance) };
  }

  /**
   * PUT /pets/mentored: the pet that grows once the active one is adult.
   * Any owned non-adult pet, the active one included; null = automatic.
   */
  async setMentored(userId: string, key: string | null): Promise<PetsOverview> {
    if (key === null) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { mentoredPetId: null },
      });
    } else {
      const instance = await this.findOwned(userId, key);
      const { adult } = await this.config.get('pets.stageXp');
      if (instance.xp >= adult)
        throw new BadRequestException({
          code: 'pets.mentor_adult',
          message: 'This pet is already an adult',
        });
      await this.prisma.user.update({
        where: { id: userId },
        data: { mentoredPetId: instance.id },
      });
    }
    return this.overview(userId);
  }

  /**
   * PUT /pets/:key/name: through the name filter (max 20); blank clears.
   * A name that fails is 400 `pets.name_not_allowed` and nothing is stored.
   */
  async rename(
    userId: string,
    key: string,
    name: string | null,
  ): Promise<PetView> {
    const instance = await this.findOwned(userId, key);
    const nickname = cleanPetName(name);
    const updated = await this.prisma.petInstance.update({
      where: { id: instance.id },
      data: { nickname },
      include: PET_INSTANCE_INCLUDE,
    });
    return this.view(updated);
  }

  /**
   * PUT /pets/:key/accessory: the pet wears an owned PET_ACCESSORY item, or
   * none with null. Only pets whose catalog art has no built-in accessory
   * can wear one (400 `pets.accessory_slot_taken`). The item is never
   * equipped in an identity slot; the same item may be worn by several pets.
   */
  async setAccessory(
    userId: string,
    key: string,
    itemId: string | null,
  ): Promise<PetView> {
    const instance = await this.findOwned(userId, key);
    if (itemId) {
      if (petEntry(key)?.art.accessory !== 'none')
        throw new BadRequestException({
          code: 'pets.accessory_slot_taken',
          message: 'This pet already wears its own accessory',
        });
      const owned = await this.prisma.userItem.findUnique({
        where: { userId_itemId: { userId, itemId } },
        include: { item: true },
      });
      if (!owned)
        throw new ForbiddenException({
          code: 'pets.accessory_not_owned',
          message: 'You do not own this accessory',
        });
      if (owned.item.slot !== 'PET_ACCESSORY' || owned.item.deletedAt)
        throw new BadRequestException({
          code: 'pets.not_an_accessory',
          message: 'This item is not a pet accessory',
        });
    }
    const updated = await this.prisma.petInstance.update({
      where: { id: instance.id },
      data: { accessoryItemId: itemId },
      include: PET_INSTANCE_INCLUDE,
    });
    return this.view(updated);
  }

  /**
   * 'happy' when the user studied today (Streak.lastActivityDate is the local
   * day of the last activity, stored at UTC midnight), else 'sleepy'.
   */
  async mood(userId: string, now = new Date()): Promise<PetMood> {
    const [user, streak] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { timezone: true },
      }),
      this.prisma.streak.findUnique({
        where: { userId },
        select: { lastActivityDate: true },
      }),
    ]);
    if (!streak) return 'sleepy';
    const today = localDateKey(now, user?.timezone || DEFAULT_TZ);
    return streak.lastActivityDate.toISOString().slice(0, 10) === today
      ? 'happy'
      : 'sleepy';
  }

  private async findOwned(
    userId: string,
    key: string,
  ): Promise<PetInstanceRow> {
    const instance = await this.prisma.petInstance.findUnique({
      where: { userId_entryKey: { userId, entryKey: key } },
      include: PET_INSTANCE_INCLUDE,
    });
    if (!instance || !petEntry(key)) throw notOwned();
    return instance;
  }

  private async view(instance: PetInstanceRow): Promise<PetView> {
    const view = toPetView(instance, await this.config.get('pets.stageXp'));
    if (!view) throw notOwned();
    return view;
  }
}
