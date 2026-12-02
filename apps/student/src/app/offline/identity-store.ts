import type {
  IdentityColorKey,
  IdentitySlot,
  PetMood,
  PublicPet,
} from '@codify/api-client';
import { idbAvailable, idbStores, tx } from './db.js';

/** Owned item, trimmed to what the offline dressing room + header need. */
export interface CachedOwnedItem {
  id: string;
  slug: string;
  name: string;
  slot: string;
  rarity: string;
  spriteAssetId: string;
  /** Resolved uploaded-sprite URL (cached with the persistent assets). */
  spriteUrl?: string | null;
  equipped: boolean;
}

export interface CachedSubscription {
  planId: string;
  planName: string;
  status: string;
  source: string;
  currentPeriodEnd: string;
  grantsAccess: boolean;
}

/** The active pet (GET /me/identity `pet`, mood from GET /pets). */
export interface CachedActivePet extends PublicPet {
  mood?: PetMood;
  /**
   * Device-local day (YYYY-MM-DD) the mood was read. "happy" means
   * "studied today", so a mood from another day reads as sleepy.
   */
  moodDate?: string;
}

/** An equipped identity cosmetic (GET /me/identity `equipped`). */
export interface CachedEquippedRef {
  itemId: string;
  /** `frame:<key>` / `habitat:<key>` / `trick:<key>` / `color:#hex` / upload ref. */
  spriteAssetId: string;
  /** Resolved uploaded-sprite URL (cached with the persistent assets). */
  spriteUrl?: string | null;
}

/** The account-level look: frame, habitat, trick and the stored colour. */
export interface CachedLook {
  equipped: Record<IdentitySlot, CachedEquippedRef | undefined>;
  /** As stored; null resolves to the per-user default. */
  color: IdentityColorKey | null;
}

export interface CachedBadge {
  slug: string;
  name: string;
  iconName: string | null;
}

/**
 * Identity bundle cached on sign-in so the app renders an authenticated
 * shell offline (docs/16 §4): user, locale, level, XP, coins, streak, owned
 * items, the look (frame, habitat, trick, colour), active pet, active
 * subscription, badges. Never the auth provider's photo (spec §5.5).
 * Server is the source of truth; this is a read-through cache.
 */
export interface CachedIdentity {
  /** AuthService user id (what the offline queue is keyed by). */
  userId: string;
  /** Server `User.id` (RevenueCat app user id, analytics). */
  serverUserId?: string;
  email: string;
  displayName: string;
  locale: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN' | 'SUPPORT';
  totalXp: number;
  coins: number;
  level?: number;
  streakDays?: number;
  longestStreakDays?: number;
  freezesAvailable?: number;
  /** GET /me/identity equips + colour; null/absent before the first fetch. */
  look?: CachedLook | null;
  ownedItems?: CachedOwnedItem[];
  /** The pet in the portraits and the spot scenes; null when none. */
  activePet?: CachedActivePet | null;
  subscription?: CachedSubscription | null;
  activePlanIds?: string[];
  badges?: CachedBadge[];
  /** Wall-clock ms of the last successful refresh. */
  fetchedAt: number;
}

/** Offline identity stays usable this long after the last refresh (Clerk session max). */
export const IDENTITY_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

const KEY = 'current';

export const IdentityStore = {
  async get(): Promise<CachedIdentity | null> {
    if (!idbAvailable()) return null;
    const v = await tx<CachedIdentity | undefined>(
      idbStores.STORE_IDENTITY,
      'readonly',
      (s) => s.get(KEY) as IDBRequest<CachedIdentity | undefined>,
    );
    return v ?? null;
  },
  async set(identity: CachedIdentity): Promise<void> {
    if (!idbAvailable()) return;
    await tx<IDBValidKey>(idbStores.STORE_IDENTITY, 'readwrite', (s) =>
      s.put(identity, KEY),
    );
  },
  async clear(): Promise<void> {
    if (!idbAvailable()) return;
    await tx<undefined>(idbStores.STORE_IDENTITY, 'readwrite', (s) =>
      s.clear(),
    );
  },
};
