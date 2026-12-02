import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
  input,
  isDevMode,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import {
  PetComponent,
  headCropViewBox,
  renderFrameSvg,
  renderHabitatSvg,
  renderPetSvg,
  safeImageUrl,
  type PetArt,
  type PetMood,
  type PetStage,
} from '@codify/avatar-art';
import {
  HABITAT_SWATCH,
  IDENTITY_COLORS,
  parseCosmeticToken,
  type IdentityColorKey,
  type TrickKey,
} from '@codify/domain';
import { SPRITE_URL_RESOLVER } from '../../atoms/item-sprite/sprite-url-resolver.js';

export interface CosmeticRef {
  spriteAssetId: string;
  /** API-resolved URL of an uploaded sprite. */
  spriteUrl?: string | null;
}

export interface PortraitIdentity {
  displayName: string;
  pet: {
    art: PetArt;
    stage: PetStage;
    nickname?: string | null;
    names?: { 'en-US': string; 'pt-BR': string };
  } | null;
  /** FRAME token (+ resolved upload URL). */
  frame: CosmeticRef | null;
  /** BACKGROUND token. */
  background: CosmeticRef | null;
  /** Already resolved. */
  color: IdentityColorKey;
  /** Own portrait only. */
  trick?: TrickKey | null;
}

export type PetPortraitVariant = 'badge' | 'card' | 'scene';

const DEFAULT_SIZE: Record<PetPortraitVariant, number> = {
  badge: 32,
  card: 80,
  scene: 160,
};
const FALLBACK_COLOR = IDENTITY_COLORS.c12;

/** Black or white ink, whichever reads better on `hex` (#rrggbb). */
function inkOn(hex: string): string {
  const n = parseInt(hex.slice(1, 7), 16);
  const lin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const l =
    0.2126 * lin((n >> 16) & 255) +
    0.7152 * lin((n >> 8) & 255) +
    0.0722 * lin(n & 255);
  return l > 0.4 ? '#1b1a24' : '#ffffff';
}

/** The initials `cdf-app-avatar` shows (kept in step, minus Ionic). */
function initialsOf(name: string): string {
  const n = name.trim();
  if (!n) return '?';
  const parts = n.split(/\s+/);
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return (
    (parts[0]?.[0] ?? '') + (parts[parts.length - 1]?.[0] ?? '')
  ).toUpperCase();
}

/**
 * A user's identity: their active pet over a habitat and in a frame (spec
 * §5.2). `badge` is the head crop on a flat disc, `card` the full pet, `scene`
 * adds mood. Without a renderable pet it shows initials on the identity
 * colour. No Ionic: the Bootstrap admin imports it via `./pet-portrait`.
 *
 *   <cdf-pet-portrait [identity]="identity" variant="badge" />
 */
@Component({
  selector: 'cdf-pet-portrait',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  imports: [PetComponent],
  styleUrl: './pet-portrait.scss',
  host: {
    class: 'cdf-pet-portrait',
    '[attr.data-variant]': 'variant()',
    '[style.width.px]': 'px()',
    '[style.height.px]': 'px()',
    '[attr.aria-hidden]': 'decorative() ? "true" : null',
    '[attr.role]': 'decorative() ? null : "img"',
    '[attr.aria-label]': 'label()',
  },
  template: `
    <span class="cdf-pet-portrait__disc" [style.background]="disc()">
      @if (variant() !== 'badge' && renderable()) {
        @if (habitatImg(); as src) {
          <img class="cdf-pet-portrait__bg" [src]="src" alt="" />
        } @else if (habitatSvg(); as svg) {
          <span class="cdf-pet-portrait__bg" [innerHTML]="svg"></span>
        }
      }
      @if (renderable() && identity().pet; as pet) {
        @if (variant() === 'badge') {
          <span class="cdf-pet-portrait__pet" [innerHTML]="badgeSvg()"></span>
        } @else {
          <cdf-pet
            class="cdf-pet-portrait__pet"
            [art]="pet.art"
            [stage]="pet.stage"
            [size]="px()"
            [animate]="own()"
            [mood]="variant() === 'scene' ? mood() : undefined"
          />
        }
      } @else {
        <span
          class="cdf-pet-portrait__initials"
          [style.color]="ink()"
          [style.font-size.px]="px() * 0.4"
          >{{ initials() }}</span
        >
      }
    </span>
    @if (frameImg(); as src) {
      <img class="cdf-pet-portrait__frame" [src]="src" alt="" />
    } @else if (frameSvg(); as svg) {
      <span class="cdf-pet-portrait__frame" [innerHTML]="svg"></span>
    }
    @if (showRing()) {
      <span
        class="cdf-pet-portrait__ring"
        [style.border-color]="ringColor()"
      ></span>
    }
  `,
})
export class PetPortrait {
  readonly identity = input.required<PortraitIdentity>();
  readonly variant = input<PetPortraitVariant>('card');
  /** Edge length in px (default 32 / 80 / 160 by variant). */
  readonly size = input<number>();
  /** `scene` only. */
  readonly mood = input<PetMood | undefined>();
  /** Follow the app-wide reactions; gates the idle animation. */
  readonly own = input(false);
  /** `aria-hidden`; false labels "{displayName}, with {nickname or species}". */
  readonly decorative = input(true);

  private readonly sanitizer = inject(DomSanitizer);
  private readonly resolver = inject(SPRITE_URL_RESOLVER, { optional: true });
  private readonly allowLocalHttp = isDevMode();

  protected readonly px = computed(
    () => this.size() ?? DEFAULT_SIZE[this.variant()],
  );
  private readonly identityHex = computed(
    () =>
      (Object.hasOwn(IDENTITY_COLORS, this.identity().color)
        ? IDENTITY_COLORS[this.identity().color]
        : null) ?? FALLBACK_COLOR,
  );

  private readonly bg = computed(() =>
    parseCosmeticToken(this.identity().background?.spriteAssetId),
  );
  private readonly fr = computed(() =>
    parseCosmeticToken(this.identity().frame?.spriteAssetId),
  );

  /** The pet as an SVG string, or null when the client cannot draw it. */
  private readonly petSvg = computed<string | null>(() => {
    const pet = this.identity().pet;
    if (!pet) return null;
    try {
      return renderPetSvg(pet.art, {
        stage: pet.stage,
        ...(this.variant() === 'badge'
          ? { viewBox: headCropViewBox(pet.art, pet.stage) }
          : {}),
      });
    } catch (e) {
      if (isDevMode())
        console.warn('cdf-pet-portrait: cannot render pet, using initials', e);
      return null;
    }
  });
  protected readonly renderable = computed(() => this.petSvg() !== null);
  // Safe: produced by renderPetSvg from enum-typed art and #rrggbb colours.
  protected readonly badgeSvg = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(this.petSvg() ?? ''),
  );

  /** No renderable pet: initials on the identity colour (habitat ignored). */
  protected readonly disc = computed(() => {
    const t = this.renderable() ? this.bg() : null;
    if (t?.kind === 'habitat') return HABITAT_SWATCH[t.key];
    if (t?.kind === 'color') return t.hex;
    return this.identityHex();
  });
  protected readonly ink = computed(() => inkOn(this.identityHex()));
  protected readonly initials = computed(() =>
    initialsOf(this.identity().displayName),
  );

  private imageOf(ref: CosmeticRef | null): string | null {
    if (!ref?.spriteUrl) return null;
    const url = this.resolver?.resolve(ref.spriteUrl) ?? ref.spriteUrl;
    return safeImageUrl(url, { allowLocalHttp: this.allowLocalHttp });
  }
  private static trusted(sanitizer: DomSanitizer, svg: string): SafeHtml {
    return sanitizer.bypassSecurityTrustHtml(svg);
  }
  private layer(svg: string): SafeHtml {
    return PetPortrait.trusted(
      this.sanitizer,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${svg}</svg>`,
    );
  }

  protected readonly habitatImg = computed(() =>
    this.bg()?.kind === 'upload' ? this.imageOf(this.identity().background) : null,
  );
  protected readonly habitatSvg = computed(() => {
    const t = this.bg();
    // Trusted: drawn by renderHabitatSvg from a registered key.
    return t?.kind === 'habitat' ? this.layer(renderHabitatSvg(t.key)) : null;
  });
  protected readonly frameImg = computed(() =>
    this.variant() !== 'badge' && this.fr()?.kind === 'upload'
      ? this.imageOf(this.identity().frame)
      : null,
  );
  protected readonly frameSvg = computed(() => {
    const t = this.fr();
    return t?.kind === 'frame' ? this.layer(renderFrameSvg(t.key)) : null;
  });
  /** A drawn frame replaces the plain ring (except at badge size, where it stays). */
  protected readonly showRing = computed(
    () => this.variant() === 'badge' || !(this.frameSvg() || this.frameImg()),
  );
  protected readonly ringColor = computed(() => {
    const t = this.fr();
    return t?.kind === 'color' ? t.hex : null;
  });

  protected readonly label = computed(() => {
    if (this.decorative()) return null;
    const id = this.identity();
    const pet = id.pet;
    if (!pet) return id.displayName;
    const pt =
      typeof document !== 'undefined' &&
      document.documentElement.lang.toLowerCase().startsWith('pt');
    const species =
      pet.names?.[pt ? 'pt-BR' : 'en-US'] ??
      (pet.art.kind === 'species' ? pet.art.species : 'monstrinho');
    return `${id.displayName}, with ${pet.nickname || species}`;
  });
}
