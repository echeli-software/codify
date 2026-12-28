import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  isDevMode,
  signal,
  untracked,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import {
  PetComponent,
  TRICK_MS,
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
  petSpeciesName,
  type IdentityColorKey,
  type TrickKey,
} from '@codify/domain';
import { I18nService } from '@codify/i18n';
import { SPRITE_URL_RESOLVER } from '../../atoms/item-sprite/sprite-url-resolver.js';
import {
  PET_HOP_MS,
  PET_VOICE,
  PetReactionService,
} from './pet-reaction.service.js';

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

function prefersReducedMotion(): boolean {
  if (typeof document === 'undefined') return true;
  if (document.documentElement.classList.contains('cdf-reduced-motion'))
    return true;
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** The initials `cdf-app-avatar` shows (kept in step, minus Ionic). */
function initialsOf(name: string | null | undefined): string {
  // The name can be missing for a moment while the session loads.
  const n = (name ?? '').trim();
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
    '(click)': 'onTap()',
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
            [reaction]="reaction()"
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
  private readonly reactions = inject(PetReactionService);
  private readonly i18n = inject(I18nService);
  private readonly voice = inject(PET_VOICE, { optional: true });

  /** What the inner `cdf-pet` plays; own portraits only. */
  protected readonly reaction = signal<'none' | 'hop' | TrickKey>('none');

  constructor() {
    const host = inject(ElementRef).nativeElement as HTMLElement;
    let timer: ReturnType<typeof setTimeout> | null = null;
    this.play = (kind) => {
      if (!this.own() || prefersReducedMotion()) return;
      if (timer) clearTimeout(timer);
      const key = this.identity().trick ?? 'spin';
      this.reaction.set(kind === 'hop' ? 'hop' : key);
      timer = setTimeout(
        () => {
          timer = null;
          this.reaction.set('none');
        },
        kind === 'hop' ? PET_HOP_MS : TRICK_MS[key],
      );
    };

    // A cached Ionic page stays mounted but hidden: the first observer
    // callback says whether we start on screen; without IntersectionObserver
    // (tests, old WebViews) we always are.
    const canObserve = typeof IntersectionObserver === 'function';
    let visible = !canObserve;
    // The app-wide cheer already shown, so it plays only once.
    let shownCheerAt: number | null = null;
    const replayRecentCheer = () => {
      if (!this.own() || this.reactions.held()) return;
      const at = this.reactions.lastCheerAt();
      if (at === null || at === shownCheerAt) return;
      if (!this.reactions.isCheerRecent()) return;
      shownCheerAt = at;
      this.play(this.reactions.lastCheerKind() === 'levelUp' ? 'trick' : 'hop');
    };

    effect(() => {
      // Also when a hold ends, after the reaction itself is over.
      this.reactions.reaction();
      if (!this.own() || this.reactions.held()) return;
      // Hidden now: replay when it comes back into view instead.
      if (visible) untracked(replayRecentCheer);
    });

    let observer: IntersectionObserver | null = null;
    afterNextRender(() => {
      // `own` may flip later: `replayRecentCheer` gates on it per call.
      if (canObserve) {
        observer = new IntersectionObserver((entries) => {
          const now = entries[entries.length - 1]?.isIntersecting ?? visible;
          if (now && !visible) replayRecentCheer();
          visible = now;
        });
        observer.observe(host);
      }
      // Mounted after a cheer nobody saw (the lesson flow has no pet).
      if (visible) replayRecentCheer();
    });
    inject(DestroyRef).onDestroy(() => {
      observer?.disconnect();
      if (timer) clearTimeout(timer);
    });
  }

  private readonly play: (kind: 'hop' | 'trick') => void;

  /**
   * Tapping an own card / scene portrait plays its trick, with its voice
   * (also under reduced motion, where the trick is skipped).
   */
  protected onTap(): void {
    if (this.variant() === 'badge') return;
    this.play('trick');
    const pet = this.identity().pet;
    if (this.own() && pet && this.renderable())
      this.voice?.speak(pet.art, pet.stage);
  }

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
    this.bg()?.kind === 'upload'
      ? this.imageOf(this.identity().background)
      : null,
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

  /**
   * "{displayName}, with {nickname or public species name}" (spec §5.2), in
   * the current locale. The species is the bare noun, never the entry name,
   * so the label carries no rarity, material, event or country word; a
   * monster uses its (invented) public name.
   */
  protected readonly label = computed(() => {
    if (this.decorative()) return null;
    const id = this.identity();
    const pet = id.pet;
    if (!pet) return id.displayName;
    // Read the locale signal so the label follows a language switch.
    const locale = this.i18n.currentLocale();
    const species =
      (pet.art.kind === 'species'
        ? petSpeciesName(pet.art.species, locale)
        : undefined) ||
      pet.names?.[locale] ||
      this.i18n.t('ui.petPortrait.monster');
    return this.i18n.t('ui.petPortrait.label', {
      name: id.displayName,
      pet: pet.nickname || species,
    });
  });
}
