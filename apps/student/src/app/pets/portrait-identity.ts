import type {
  EquippedRef,
  PublicIdentity,
  PublicPet,
} from '@codify/api-client';
import {
  parseCosmeticToken,
  resolveIdentityColor,
  type IdentityColorKey,
} from '@codify/domain';
import type { PortraitIdentity } from '@codify/ui-ionic';
import type { CachedIdentity } from '../offline/identity-store.js';

/**
 * The user's own look, as every own surface hands it over: the identity
 * equips (GET /me/identity or the offline bundle's `look`), the active pet
 * and the stored colour (`MeIdentity.color`).
 */
export interface OwnPortraitSource {
  displayName: string;
  activePet?: PublicPet | null;
  /** Identity equips: only FRAME, BACKGROUND and EMOTE are read. */
  equipped?: Partial<
    Record<
      string,
      Pick<EquippedRef, 'spriteAssetId'> & { spriteUrl?: string | null }
    >
  > | null;
  /** The stored colour; null/absent resolves to the per-user default. */
  color?: string | null;
}

/**
 * What a surface hands over: the own look, or another user's server-built
 * `PublicIdentity` (league, friends, public profile) — colour resolved, no
 * nickname.
 */
export type PortraitSource = OwnPortraitSource | PublicIdentity;

export interface PortraitOptions {
  /** The user's own portrait: the equipped trick plays (never on others'). */
  own?: boolean;
}

/**
 * The single place a `PortraitIdentity` is built (Look panel, Today, Profile,
 * shop try-on, shell, league, friends, public profile): every surface shows
 * the same user in the same colour, `resolveIdentityColor(userId, stored)`.
 */
export function toPortraitIdentity(
  src: PortraitSource,
  userId: string,
  opts: PortraitOptions = {},
): PortraitIdentity {
  if (isPublic(src)) {
    return {
      displayName: src.displayName,
      pet: src.pet
        ? { art: src.pet.art, stage: src.pet.stage, names: src.pet.names }
        : null,
      frame: src.frame
        ? {
            spriteAssetId: src.frame.spriteAssetId,
            spriteUrl: src.frame.spriteUrl,
          }
        : null,
      background: src.background
        ? {
            spriteAssetId: src.background.spriteAssetId,
            spriteUrl: src.background.spriteUrl,
          }
        : null,
      color: resolveIdentityColor(userId, src.color) as IdentityColorKey,
    };
  }
  const ref = (slot: string) => {
    const e = src.equipped?.[slot];
    return e
      ? { spriteAssetId: e.spriteAssetId, spriteUrl: e.spriteUrl ?? null }
      : null;
  };
  const pet = src.activePet ?? null;
  const out: PortraitIdentity = {
    displayName: src.displayName,
    pet: pet
      ? {
          art: pet.art,
          stage: pet.stage,
          nickname: pet.nickname,
          names: pet.names,
        }
      : null,
    frame: ref('FRAME'),
    background: ref('BACKGROUND'),
    color: resolveIdentityColor(userId, src.color) as IdentityColorKey,
  };
  if (opts.own) {
    const t = parseCosmeticToken(src.equipped?.['EMOTE']?.spriteAssetId);
    out.trick = t?.kind === 'trick' ? t.key : null;
  }
  return out;
}

function isPublic(src: PortraitSource): src is PublicIdentity {
  return 'frame' in src && 'background' in src && !('equipped' in src);
}

/**
 * The signed-in user's own portrait from the offline identity bundle (Today,
 * Profile, shop, shell): renders offline. `pet` overrides the bundle's pet
 * (e.g. `ActivePetService.pet()`, which carries today's mood). Colour is
 * resolved against the server user id, as the API does.
 */
export function ownPortrait(
  bundle: CachedIdentity | null,
  opts: {
    pet?: PublicPet | null;
    displayName?: string;
    /** Replaces the bundle's equips (e.g. GET /me/identity plus a try-on). */
    equipped?: OwnPortraitSource['equipped'];
    /** Replaces the bundle's stored colour (e.g. GET /me/identity). */
    color?: string | null;
  } = {},
): PortraitIdentity | null {
  if (!bundle) return null;
  return toPortraitIdentity(
    {
      displayName: opts.displayName ?? bundle.displayName,
      activePet: opts.pet !== undefined ? opts.pet : bundle.activePet,
      equipped:
        opts.equipped !== undefined
          ? opts.equipped
          : (bundle.look?.equipped ?? null),
      color:
        opts.color !== undefined ? opts.color : (bundle.look?.color ?? null),
    },
    bundle.serverUserId ?? bundle.userId,
    { own: true },
  );
}
