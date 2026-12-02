import type { EquippedRef, PublicPet } from '@codify/api-client';
import {
  parseCosmeticToken,
  resolveIdentityColor,
  type IdentityColorKey,
} from '@codify/domain';
import type { PortraitIdentity } from '@codify/ui-ionic';

/**
 * What every client surface hands over to build a `PortraitIdentity`. In
 * Phase 1 it is the GET /avatar equips plus the cached active pet; later
 * tasks add the stored colour (`MeIdentity.color`) and the public bundle.
 */
export interface PortraitSource {
  displayName: string;
  activePet?: PublicPet | null;
  /** GET /avatar `equipped`: only FRAME, BACKGROUND and EMOTE are read. */
  equipped?: Partial<
    Record<
      string,
      Pick<EquippedRef, 'spriteAssetId'> & { spriteUrl?: string | null }
    >
  > | null;
  /** The stored colour; null/absent resolves to the per-user default. */
  color?: string | null;
}

export interface PortraitOptions {
  /** The user's own portrait: the equipped trick plays (never on others'). */
  own?: boolean;
}

/**
 * The single place a `PortraitIdentity` is built (Look panel, Today, Profile,
 * shop try-on, shell): every surface shows the same user in the same colour,
 * `resolveIdentityColor(userId, stored)`.
 */
export function toPortraitIdentity(
  src: PortraitSource,
  userId: string,
  opts: PortraitOptions = {},
): PortraitIdentity {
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
