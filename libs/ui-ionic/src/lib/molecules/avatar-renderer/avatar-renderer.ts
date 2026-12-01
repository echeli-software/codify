import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  isDevMode,
  output,
  signal,
  untracked,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { TranslatePipe } from '@codify/i18n';
import {
  PetComponent,
  RARITY_GLOW,
  renderAvatarSvg,
  safeImageUrl,
  type AvatarEquippedArt,
  type PetArt,
  type PetMood,
  type PetStage,
} from '@codify/avatar-art';
import { SPRITE_URL_RESOLVER } from '../../atoms/item-sprite/sprite-url-resolver.js';
import {
  AVATAR_REACTION_MS,
  AvatarReactionService,
  type AvatarReaction,
} from './avatar-reaction.service.js';

export type AvatarSlot =
  | 'PET_ACCESSORY'
  | 'BACKGROUND'
  | 'TOP'
  | 'HAT'
  | 'HAIR'
  | 'GLASSES'
  | 'ACCESSORY'
  | 'FRAME'
  | 'EMOTE'
  | 'HELD'
  | 'BACK';

/**
 * One equipped item as the renderer takes it: the `AvatarEquippedArt`
 * entry of `@codify/avatar-art`, plus the API's raw `spriteUrl` (resolved
 * through `SPRITE_URL_RESOLVER` into `imageUrl`) and a name for the label.
 */
export interface AvatarSprite {
  /** `part:<key>`, a token (`emoji:🐈` / `color:#88ccff`) or an Asset id. */
  spriteAssetId: string;
  /** Resolved image URL for an uploaded sprite (API `spriteUrl`). */
  spriteUrl?: string | null;
  /** Already-resolved image URL; wins over `spriteUrl` when set. */
  imageUrl?: string | null;
  name?: string;
  rarity?: string;
}

/** AvatarConfig v2 as stored; every field optional / tolerant. */
export interface AvatarConfigLike {
  v?: number;
  seed?: string;
  skinColor?: string;
  hair?: string;
  hairColor?: string;
  eyes?: string;
  eyebrows?: string;
  mouth?: string;
  glasses?: string;
  earrings?: string;
  features?: string[];
  shirtColor?: string;
}

/** The pet beside the avatar (the API's `PublicPet`, plus the mood). */
export interface AvatarPet {
  art: PetArt;
  stage?: PetStage;
  mood?: PetMood;
}

/** Glow colours per rarity; lives in avatar-art, re-exported for old imports. */
export { RARITY_GLOW };
export type { AvatarReaction };

/** Slots drawn by `renderAvatarSvg`, in a fixed order (stable memo key). */
const ART_SLOTS: readonly AvatarSlot[] = [
  'BACKGROUND',
  'BACK',
  'TOP',
  'HAIR',
  'GLASSES',
  'HAT',
  'ACCESSORY',
  'HELD',
  'FRAME',
  'EMOTE',
];

let rendererSeq = 0;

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

/**
 * The Avatar 2.0 avatar (spec §5): the DiceBear Adventurer head on the drawn
 * bust with item part layers, composed by `renderAvatarSvg` and injected as
 * one SVG. That markup is trusted: the config is normalised to allow-lists,
 * part art is static code, glyphs/URLs are escaped and image URLs pass
 * `safeImageUrl`. The SVG is memoised on the config + equipped art, so
 * change detection never re-renders an unchanged avatar.
 *
 * `pet` draws the learner's `cdf-pet` at the bottom left (30% of the size,
 * at least 28px on small avatars), inset past the rounded corner and the
 * level ring, clear of the HELD item at the lower right of the bust. An item image
 * that fails to load is dropped (the composite re-renders without it).
 * `animate` adds a 2px idle bob; `reaction` (or, while it is `'none'`, the
 * app-wide `AvatarReactionService`) plays a cheer hop or a wave tilt, and
 * the pet hops along with every cheer (replays included). No motion under
 * reduced motion. With `interactive` the avatar is a button
 * that emits `avatarClick` (tap-to-customize).
 */
@Component({
  selector: 'cdf-avatar-renderer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, PetComponent],
  template: `
    <div
      class="avatar"
      [class.avatar--ring]="showLevelRing() || ringFromFrame()"
      [class.avatar--interactive]="interactive()"
      [class.avatar--animate]="animate()"
      [class.cdf-avatar--cheer]="playing() === 'cheer'"
      [class.cdf-avatar--wave]="playing() === 'wave'"
      [style.width.px]="size()"
      [style.height.px]="size()"
      [style.--ring-color]="ringColor()"
      [attr.role]="interactive() ? 'button' : 'img'"
      [attr.tabindex]="interactive() ? 0 : null"
      [attr.aria-label]="
        interactive()
          ? ('ui.avatar.customize' | translate)
          : itemNames().length
            ? ('ui.avatar.wearing'
              | translate: { items: itemNames().join(', ') })
            : ('ui.avatar.label' | translate)
      "
      (click)="onClick()"
      (keydown.enter)="onClick()"
      (keydown.space)="onKeySpace($event)"
    >
      <div class="avatar__art" aria-hidden="true" [innerHTML]="svg()"></div>

      @if (pet(); as p) {
        <span class="avatar__pet" aria-hidden="true">
          <cdf-pet
            [art]="p.art"
            [stage]="p.stage ?? 'adult'"
            [mood]="p.mood"
            [size]="petSize()"
            [animate]="animate()"
            [reaction]="petReaction()"
          />
        </span>
      }

      @if (showLevelRing() && level() !== null) {
        <span class="avatar__level">{{ level() }}</span>
      }
    </div>
  `,
  styles: [
    `
      :host {
        display: inline-block;
        line-height: 0;
      }
      .avatar {
        position: relative;
        border-radius: 18px;
        display: inline-block;
        background: var(--cdf-color-surface-2, #eef1f6);
        transform-origin: 50% 100%;
      }
      .avatar--ring {
        box-shadow: 0 0 0 3px
          var(--ring-color, var(--cdf-color-primary, #5b8def));
      }
      .avatar--interactive {
        cursor: pointer;
      }
      .avatar--interactive:focus-visible {
        outline: 3px solid var(--cdf-color-primary, #5b8def);
        outline-offset: 3px;
      }
      .avatar__art {
        width: 100%;
        height: 100%;
        border-radius: inherit;
        overflow: hidden;
      }
      .avatar__art ::ng-deep .cdf-avatar-art {
        display: block;
        width: 100%;
        height: 100%;
      }
      /* Motion moves the whole avatar (art, ring, pet, badge) as one. */
      .avatar.avatar--animate {
        animation: cdf-avatar-bob 3s ease-in-out infinite;
      }
      .avatar.cdf-avatar--cheer {
        animation: cdf-avatar-cheer 400ms cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .avatar.cdf-avatar--wave {
        animation: cdf-avatar-wave 600ms ease-in-out;
      }
      @keyframes cdf-avatar-bob {
        0%,
        100% {
          transform: translateY(0);
        }
        50% {
          transform: translateY(-2px);
        }
      }
      @keyframes cdf-avatar-cheer {
        0%,
        100% {
          transform: translateY(0);
        }
        45% {
          transform: translateY(-10px);
        }
      }
      @keyframes cdf-avatar-wave {
        0%,
        50%,
        100% {
          transform: rotate(0deg);
        }
        12.5%,
        62.5% {
          transform: rotate(6deg);
        }
        37.5%,
        87.5% {
          transform: rotate(-6deg);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .avatar.avatar--animate,
        .avatar.cdf-avatar--cheer,
        .avatar.cdf-avatar--wave {
          animation: none;
        }
      }
      :host-context(.cdf-reduced-motion) .avatar {
        animation: none !important;
      }
      /*
       * Bottom-left, inset past the 18px rounded corner and the level ring
       * (the HELD item sits at the lower right of the bust).
       */
      .avatar__pet {
        position: absolute;
        left: max(6%, 6px);
        bottom: max(6%, 6px);
        line-height: 0;
        pointer-events: none;
      }
      .avatar__level {
        position: absolute;
        bottom: -8px;
        right: -8px;
        background: var(--ring-color, var(--cdf-color-primary, #5b8def));
        color: var(--cdf-color-ink, #111827);
        font-size: 11px;
        font-weight: 700;
        line-height: 1;
        min-width: 20px;
        height: 20px;
        padding: 0 5px;
        border-radius: 10px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 2px solid var(--cdf-color-surface, #fff);
      }
    `,
  ],
})
export class AvatarRenderer {
  readonly config = input<AvatarConfigLike | null>(null);
  readonly equipped = input<Partial<Record<AvatarSlot, AvatarSprite>>>({});
  readonly size = input<number>(160);
  readonly level = input<number | null>(null);
  readonly showLevelRing = input<boolean>(false);
  /** Idle bob (2px every 3s; never under reduced motion). */
  readonly animate = input<boolean>(false);
  /** Render as a button that emits `avatarClick` (tap-to-customize). */
  readonly interactive = input<boolean>(false);
  /** A one-off reaction; `'none'` follows `AvatarReactionService`. */
  readonly reaction = input<AvatarReaction>('none');
  /**
   * Seed for the parts a partial (or missing) config leaves out — pass the
   * user id so every screen draws the same face as GET /avatar.
   */
  readonly seed = input<string | undefined>(undefined);
  /** The active pet, drawn beside the avatar; null draws none. */
  readonly pet = input<AvatarPet | null>(null);

  readonly avatarClick = output<void>();

  private readonly resolver = inject(SPRITE_URL_RESOLVER, { optional: true });
  private readonly sanitizer = inject(DomSanitizer);
  private readonly reactions = inject(AvatarReactionService);
  private readonly idPrefix = `cdf-avr${++rendererSeq}`;
  private readonly allowLocalHttp = isDevMode();

  /** Image URLs that failed to load → drawn without them. */
  private readonly failedUrls = signal<ReadonlySet<string>>(new Set());

  /** The reaction currently playing (class on the root while it runs). */
  protected readonly playing = signal<AvatarReaction>('none');

  /** 30% of the avatar; small avatars get up to 28px (40% at most). */
  protected readonly petSize = computed(() => {
    const size = this.size();
    return Math.max(
      Math.round(size * 0.3),
      Math.min(28, Math.round(size * 0.4)),
    );
  });
  /**
   * The pet hops with every cheer the avatar plays (its own, the app-wide
   * one and the recent-cheer replay; never under reduced motion, where no
   * cheer plays). Back to `'none'` when the cheer ends, so the next one
   * retriggers the hop.
   */
  protected readonly petReaction = computed(() =>
    this.playing() === 'cheer' ? 'hop' : 'none',
  );

  constructor() {
    const host = inject(ElementRef).nativeElement as HTMLElement;
    // `error` doesn't bubble, and the SVG is injected markup: listen in the
    // capture phase on the host for any <image> / <img> that fails.
    const onError = (ev: Event) => {
      const t = ev.target as Element | null;
      const url = t?.getAttribute?.('href') ?? t?.getAttribute?.('src');
      if (url) this.markFailed(url);
    };
    host.addEventListener('error', onError, true);

    let timer: ReturnType<typeof setTimeout> | null = null;
    const play = (r: Exclude<AvatarReaction, 'none'>) => {
      if (prefersReducedMotion()) return;
      if (timer) clearTimeout(timer);
      this.playing.set(r);
      timer = setTimeout(() => {
        timer = null;
        this.playing.set('none');
      }, AVATAR_REACTION_MS[r]);
    };

    // Visibility: a cached Ionic page (Today under a lesson) stays mounted
    // but hidden. With IntersectionObserver the first callback says whether
    // we start on screen; without it (tests, old WebViews) we always are.
    const canObserve = typeof IntersectionObserver === 'function';
    let visible = !canObserve;
    // The app-wide cheer this renderer has shown, so it plays only once.
    let shownCheerAt: number | null = null;
    const replayRecentCheer = () => {
      const at = this.reactions.lastCheerAt();
      if (at === null || at === shownCheerAt) return;
      if (!this.reactions.isCheerRecent()) return;
      shownCheerAt = at;
      play('cheer');
    };

    effect(() => {
      const own = this.reaction();
      const r = own !== 'none' ? own : this.reactions.reaction();
      if (r === 'none') return;
      if (own === 'none' && r === 'cheer') {
        // Hidden now: replay when it comes back into view instead.
        if (visible) untracked(replayRecentCheer);
        return;
      }
      play(r);
    });

    let observer: IntersectionObserver | null = null;
    if (canObserve) {
      observer = new IntersectionObserver((entries) => {
        const now = entries[entries.length - 1]?.isIntersecting ?? visible;
        if (now && !visible) replayRecentCheer();
        visible = now;
      });
      observer.observe(host);
    }
    // Mounted after a cheer nobody saw (the lesson flow has no avatar).
    afterNextRender(() => {
      if (visible) replayRecentCheer();
    });

    inject(DestroyRef).onDestroy(() => {
      host.removeEventListener('error', onError, true);
      observer?.disconnect();
      if (timer) clearTimeout(timer);
    });
  }

  private markFailed(url: string): void {
    if (this.failedUrls().has(url)) return;
    this.failedUrls.update((s) => new Set(s).add(url));
  }

  protected onClick(): void {
    if (this.interactive()) this.avatarClick.emit();
  }

  protected onKeySpace(ev: Event): void {
    if (!this.interactive()) return;
    ev.preventDefault();
    this.avatarClick.emit();
  }

  /** The image URL to draw for an item, or null (none, unsafe, failed). */
  private imageUrlOf(s: AvatarSprite): string | null {
    const raw =
      s.imageUrl ??
      (s.spriteUrl
        ? (this.resolver?.resolve(s.spriteUrl) ?? s.spriteUrl)
        : null);
    const url = safeImageUrl(raw, { allowLocalHttp: this.allowLocalHttp });
    return url && !this.failedUrls().has(url) ? url : null;
  }

  /** Equipped items as `renderAvatarSvg` input. */
  private readonly art = computed<AvatarEquippedArt>(() => {
    const eq = this.equipped() ?? {};
    const out: AvatarEquippedArt = {};
    for (const slot of ART_SLOTS) {
      const s = eq[slot];
      if (!s || typeof s.spriteAssetId !== 'string') continue;
      // A colour FRAME is the tinted ring (ringFromFrame), not a second
      // frame inside the art.
      if (slot === 'FRAME' && s.spriteAssetId.startsWith('color:')) continue;
      out[slot] = {
        spriteAssetId: s.spriteAssetId,
        imageUrl: this.imageUrlOf(s),
        ...(s.rarity ? { rarity: s.rarity } : {}),
      };
    }
    return out;
  });

  /** Render inputs, equal while config + art serialise the same. */
  private readonly renderArgs = computed(
    () => {
      const config = this.config();
      const equipped = this.art();
      let key: string;
      try {
        key = JSON.stringify(config ?? null) + '|' + JSON.stringify(equipped);
      } catch {
        key = `${Math.random()}`; // unserialisable config: never memoised
      }
      return { config, equipped, key };
    },
    { equal: (a, b) => a.key === b.key },
  );

  protected readonly svg = computed<SafeHtml>(() => {
    const { config, equipped } = this.renderArgs();
    return this.sanitizer.bypassSecurityTrustHtml(
      renderAvatarSvg(config, equipped, {
        idPrefix: this.idPrefix,
        allowLocalHttp: this.allowLocalHttp,
        seedFallback: this.seed(),
      }),
    );
  });

  private readonly frameColor = computed(() => {
    const id = this.equipped()?.['FRAME']?.spriteAssetId ?? '';
    const color = id.startsWith('color:') ? id.slice(6) : '';
    return /^#[0-9a-f]{3,8}$/i.test(color) ? color : null;
  });
  protected readonly ringFromFrame = computed(() => this.frameColor() !== null);
  protected readonly ringColor = computed(
    () => this.frameColor() ?? 'var(--cdf-color-primary, #5b8def)',
  );

  protected readonly itemNames = computed(() =>
    Object.values(this.equipped() ?? {})
      .map((s) => s?.name)
      .filter((n): n is string => !!n),
  );
}
