import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
  type ElementRef,
} from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '@codify/auth';
import { GamificationClient, LeaguesClient } from '@codify/api-client';
import {
  MotionAndSoundService,
  OverlayHostService,
  RewardOrchestrator,
  SoundService,
  type RewardKind,
  type RewardToastEvent,
} from '@codify/gamification-engine';
import { I18nService, TranslatePipe } from '@codify/i18n';
import {
  BadgeUnlockOverlay,
  CoinBadge,
  Icon,
  LevelUpModal,
  PetGrowthOverlay,
  XpBadge,
} from '@codify/ui-ionic';
import { TelemetryService } from './telemetry/telemetry.service.js';
import { NetworkStatusService } from './offline/network-status.service.js';
import { leaguePromotionPayload } from './components/reward-grant.js';
import { rewardLines } from './components/reward-lines.js';
import {
  RewardAnchorService,
  type RewardSlot,
} from './components/reward-anchor.service.js';

/** How long the reward toast stays on screen. */
export const REWARD_TOAST_MS = 5000;

/** Shown this long in the completion card, a reward counts as read. */
export const CARD_READ_MS = 1500;

/** localStorage key: the last league week whose promotion was celebrated. */
export const LEAGUE_CELEBRATED_KEY = 'cdf.league.promotionCelebrated';

/** Celebration kind for the `reward_celebration_shown` event. */
function celebrationKind(kinds: readonly RewardKind[]): string {
  if (kinds.includes('levelUp')) return 'level_up';
  if (kinds.includes('badgeUnlock')) return 'badge';
  if (kinds.includes('streakMilestone')) return 'streak_milestone';
  if (kinds.includes('leaguePromotion')) return 'league';
  return 'lesson';
}

/**
 * Mounts the orchestrator's UI, once in the AppShell, so any page can
 * `RewardOrchestrator.grant()` and get the celebration:
 *   - level-up / badge modals, the growth scene of a pet, streak-milestone and league-promotion
 *     celebrations (docs/07 §11);
 *   - the reward toast: gains, XP and coin factors separately ("why am I
 *     getting Xx?", docs/07 §3), bonus lines (perfect quiz, streak
 *     milestone), coins held for the weekly bonus, completed quests, the
 *     every-3-lessons micro-celebration and a surprise boost that started.
 *     While a lesson completion card is on screen (`RewardAnchorService`)
 *     the card draws all that and this region only reads it out;
 *   - the league-promotion banner, which stays into the next route;
 *   - the surprise-boost chip (no ticking time) (docs/10 §6).
 * It also emits the reward analytics events (docs/10 §14: level_up,
 * badge_unlocked, quest_complete, streak_extended / _freeze_used / _lost)
 * and, on boot, picks up a running boost and celebrates last week's league
 * promotion once.
 */
@Component({
  selector: 'cdf-reward-overlays',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LevelUpModal,
    BadgeUnlockOverlay,
    PetGrowthOverlay,
    XpBadge,
    CoinBadge,
    Icon,
    TranslatePipe,
  ],
  template: `
    @if (levelUp(); as lu) {
      <cdf-level-up-modal
        [open]="true"
        [newLevel]="lu.info.newLevel"
        [xpForNext]="lu.info.xpForNextLevel ?? null"
        (dismissed)="dismiss()"
      />
    }
    @if (badge(); as b) {
      <cdf-badge-unlock-overlay
        [open]="true"
        [name]="b.badge.name"
        [icon]="b.badge.icon"
        [description]="b.badge.description ?? null"
        (dismissed)="dismiss()"
      />
    }
    @if (grown(); as g) {
      <cdf-pet-growth-overlay
        [art]="g.art"
        [from]="g.from"
        [stage]="g.stage"
        [name]="g.name"
        [reducedMotion]="motion.reducedMotion()"
        (grew)="petGrew()"
        (dismissed)="dismiss()"
      />
    }
    @if (celebration(); as c) {
      <div
        class="cel"
        data-testid="reward-celebration"
        tabindex="-1"
        (keydown.escape)="dismiss()"
      >
        <div
          class="cel__card"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cel-title"
        >
          <p class="cel__eyebrow">{{ c.eyebrow | translate }}</p>
          <div class="cel__plate" [class.cel__plate--league]="c.league">
            <cdf-icon [name]="c.icon" size="xl" />
          </div>
          <h2 id="cel-title" class="cel__title">{{ c.title }}</h2>
          @if (c.body) {
            <p class="cel__body">{{ c.body }}</p>
          }
          @if (c.extra) {
            <p class="cel__body cel__body--strong">{{ c.extra }}</p>
          }
          <button
            #celBtn
            type="button"
            class="cel__btn"
            data-testid="reward-celebration-close"
            (click)="dismiss()"
          >
            {{ 'ui.celebration.awesome' | translate }}
          </button>
        </div>
      </div>
    }

    @if (banner(); as bn) {
      <div class="rb" role="status" data-testid="league-promotion-banner">
        <cdf-icon name="trophy" size="sm" />
        <span class="rb__text">{{
          'gamification.reward.leaguePromoted'
            | translate: { tier: 'ui.tier.' + bn.promotion.newTier | translate }
        }}</span>
        <button
          type="button"
          class="rb__close"
          [attr.aria-label]="'gamification.reward.bannerDismiss' | translate"
          (click)="dismissBanner()"
        >
          <cdf-icon name="close" size="xs" />
        </button>
      </div>
    }

    <div class="sr" aria-live="polite">
      @if (boost(); as bo) {
        <span data-testid="surprise-boost">{{
          'gamification.boost.label' | translate: { value: bo.value }
        }}</span>
      }
    </div>

    <!-- One live region for every reward. On the lesson page the completion
         card draws the reward, so here it is only read out. -->
    <div class="rt" [class.rt--spoken]="inCard()" aria-live="polite">
      @if (toast(); as t) {
        <div
          class="rt__toast"
          [attr.data-testid]="inCard() ? 'reward-spoken' : 'reward-toast'"
          [attr.data-toast-id]="t.id"
        >
          <span class="sr" data-testid="reward-gains-spoken">{{
            spokenGains()
          }}</span>
          <div class="rt__gains" aria-hidden="true">
            @if (t.xp > 0) {
              <cdf-xp-badge [value]="t.xp" size="sm" tone="gain" />
            }
            @if (t.coins > 0) {
              <cdf-coin-badge
                [value]="t.coins"
                size="sm"
                tone="gain"
                [showLabel]="true"
              />
            }
          </div>
          @for (line of lines(); track $index) {
            <p
              class="rt__line"
              [class.rt__line--muted]="line.muted"
              [attr.data-testid]="'reward-' + line.kind"
            >
              {{ line.text }}
            </p>
          }
          @if (!inCard()) {
            <button
              type="button"
              class="rt__close"
              [attr.aria-label]="'common.close' | translate"
              (click)="hide()"
            >
              <cdf-icon name="close" size="sm" />
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .rt {
        position: fixed;
        left: 50%;
        transform: translateX(-50%);
        bottom: calc(72px + env(safe-area-inset-bottom, 0px));
        z-index: 1000;
        width: min(420px, calc(100vw - 32px));
        pointer-events: none;
      }
      .rt__toast {
        pointer-events: auto;
        position: relative;
        background: var(--cdf-color-surface);
        color: var(--cdf-color-text);
        border: 1px solid var(--cdf-color-border);
        border-radius: 14px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.18);
        padding: 12px 40px 12px 14px;
      }
      .rt__gains {
        display: flex;
        gap: 8px;
        align-items: center;
        flex-wrap: wrap;
      }
      /* On the lesson page the card shows it; this is for screen readers. */
      .rt.rt--spoken {
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }
      .rt__line {
        margin: 6px 0 0;
        font-size: var(--cdf-font-size-sm);
        color: var(--cdf-color-text);
        font-weight: 600;
      }
      .rt__line--muted {
        color: var(--cdf-color-text-muted);
        font-weight: 400;
      }
      .rt__close,
      .rb__close {
        position: absolute;
        top: 6px;
        right: 6px;
        background: none;
        border: 0;
        padding: 6px;
        color: var(--cdf-color-text-muted);
        cursor: pointer;
        border-radius: 8px;
      }
      .rt__close:focus-visible,
      .rb__close:focus-visible,
      .cel__btn:focus-visible {
        outline: 2px solid var(--cdf-color-primary);
        outline-offset: 2px;
      }
      .rb {
        position: fixed;
        top: calc(64px + env(safe-area-inset-top, 0px));
        left: 50%;
        transform: translateX(-50%);
        z-index: 1001;
        width: min(480px, calc(100vw - 32px));
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 10px 40px 10px 14px;
        border-radius: 12px;
        background: var(--cdf-color-primary, #6d28d9);
        color: var(--cdf-color-on-primary, #fff);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
        font-weight: 600;
      }
      .rb__close {
        color: inherit;
        top: 50%;
        transform: translateY(-50%);
      }
      .rb__text {
        flex: 1;
        min-width: 0;
      }
      /* Announced to screen readers only: the header pill (shell-boost) is
         what you see. A floating chip covered buttons and cards. */
      .sr {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
      }
      .cel {
        position: fixed;
        inset: 0;
        /* Above app sheets / Ionic overlays: a celebration is modal. */
        z-index: 30000;
        display: grid;
        place-items: center;
        padding: 16px;
        background: rgba(0, 0, 0, 0.45);
      }
      .cel__card {
        width: min(360px, 100%);
        text-align: center;
        background: var(--cdf-color-surface);
        color: var(--cdf-color-text);
        border-radius: 20px;
        padding: 24px 20px 20px;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.3);
      }
      .cel__eyebrow {
        margin: 0;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        font-size: var(--cdf-font-size-sm);
        color: var(--cdf-color-text-muted);
      }
      .cel__plate {
        width: 84px;
        height: 84px;
        margin: 14px auto;
        border-radius: 50%;
        display: grid;
        place-items: center;
        color: #fff;
        background: radial-gradient(circle at 40% 30%, #ffb347, #ea580c);
      }
      .cel__plate--league {
        background: radial-gradient(circle at 40% 30%, #fde68a, #b45309);
      }
      .cel__title {
        margin: 0 0 6px;
        font-size: 1.35rem;
      }
      .cel__body {
        margin: 4px 0;
        color: var(--cdf-color-text-muted);
      }
      .cel__body--strong {
        color: var(--cdf-color-text);
        font-weight: 600;
      }
      .cel__btn {
        margin-top: 16px;
        width: 100%;
        min-height: 44px;
        border: 0;
        border-radius: 12px;
        background: var(--cdf-color-primary, #6d28d9);
        color: var(--cdf-color-on-primary, #fff);
        font-weight: 700;
        font-size: 1rem;
        cursor: pointer;
      }
      @media (min-width: 768px) {
        .rt {
          bottom: 24px;
        }
      }
      @media (prefers-reduced-motion: no-preference) {
        .rb {
          animation: cdf-pop 220ms ease-out;
        }
        .cel__card {
          animation: cdf-pop-card 220ms ease-out;
        }
      }
      @keyframes cdf-pop {
        from {
          opacity: 0;
          transform: translateX(-50%) scale(0.96);
        }
      }
      @keyframes cdf-pop-card {
        from {
          opacity: 0;
          transform: scale(0.96);
        }
      }
    `,
  ],
})
export class RewardOverlays {
  private readonly overlays = inject(OverlayHostService);
  private readonly orchestrator = inject(RewardOrchestrator);
  protected readonly motion = inject(MotionAndSoundService);
  private readonly sound = inject(SoundService);
  private readonly i18n = inject(I18nService);
  private readonly telemetry = inject(TelemetryService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly network = inject(NetworkStatusService);
  private readonly anchor = inject(RewardAnchorService);
  private readonly gamification = inject(GamificationClient);
  private readonly leagues = inject(LeaguesClient);

  protected readonly levelUp = computed(() => {
    const o = this.overlays.current();
    return o?.kind === 'level-up' ? o : null;
  });

  protected readonly badge = computed(() => {
    const o = this.overlays.current();
    return o?.kind === 'badge-unlock' ? o : null;
  });

  /** The pet that grew into a new stage (docs/08 §10). */
  protected readonly grown = computed(() => {
    const o = this.overlays.current();
    if (o?.kind !== 'pet-growth') return null;
    const { nickname, names, ...pet } = o.pet;
    return { ...pet, name: nickname || names[this.i18n.currentLocale()] };
  });

  /** Streak-milestone / league-promotion celebration card. */
  protected readonly celebration = computed(() => {
    const o = this.overlays.current();
    this.i18n.currentLocale();
    const t = (k: string, p?: Record<string, unknown>) => this.i18n.t(k, p);
    if (o?.kind === 'streak-milestone') {
      const m = o.milestone;
      const gains = [
        m.xp > 0 ? t('gamification.xp.earned', { value: m.xp }) : null,
        m.coins > 0 ? t('gamification.coin.earned', { value: m.coins }) : null,
      ].filter(Boolean);
      return {
        eyebrow: 'gamification.reward.milestoneEyebrow',
        icon: 'flame' as const,
        league: false,
        title: t('gamification.reward.streakMilestone', { days: m.days }),
        body: gains.join(' · '),
        extra: m.item
          ? t('gamification.reward.milestoneItem', { name: m.item.name })
          : null,
      };
    }
    if (o?.kind === 'league-promotion') {
      const gains = [
        o.xp > 0 ? t('gamification.xp.earned', { value: o.xp }) : null,
        o.coins > 0 ? t('gamification.coin.earned', { value: o.coins }) : null,
      ].filter(Boolean);
      return {
        eyebrow: 'gamification.reward.leagueEyebrow',
        icon: 'trophy' as const,
        league: true,
        title: t('gamification.reward.leaguePromoted', {
          tier: t(`ui.tier.${o.promotion.newTier}`),
        }),
        body: gains.join(' · '),
        extra: null,
      };
    }
    return null;
  });

  /** The toast currently on screen (one per orchestration run). */
  protected readonly toast = signal<RewardToastEvent | null>(null);
  protected readonly lines = computed(() => {
    const t = this.toast();
    this.i18n.currentLocale();
    return t ? rewardLines(t, (k, p) => this.i18n.t(k, p)) : [];
  });
  /** The completion card that took the current toast, if any. */
  private readonly takenBy = signal<RewardSlot | null>(null);
  /** The card is on screen and draws the reward: only announce it here. */
  /** "+15 XP, +8 coins": the badges have no pause between their texts. */
  protected readonly spokenGains = computed(() => {
    const t = this.toast();
    this.i18n.currentLocale();
    if (!t) return '';
    const xp = this.i18n.t('gamification.xp.earned', { value: t.xp });
    const coins = this.i18n.t('ui.coins.total', { count: t.coins });
    return [t.xp > 0 ? xp : '', t.coins > 0 ? `+${coins}` : '']
      .filter(Boolean)
      .join(', ');
  });
  protected readonly inCard = computed(() => {
    const slot = this.takenBy();
    return slot !== null && this.anchor.active() === slot;
  });
  private shownAt = 0;

  protected readonly banner = this.orchestrator.banner;
  protected readonly boost = this.orchestrator.surpriseBoost;

  private readonly celBtn = viewChild<ElementRef<HTMLButtonElement>>('celBtn');

  private lastId = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private boostTimer: ReturnType<typeof setTimeout> | null = null;
  /** Route changes since the banner appeared (it stays into the next route). */
  private bannerRoutes = 0;
  private bootChecked = false;

  constructor() {
    // Show each orchestrator toast exactly once (keyed by its id).
    effect(() => {
      const t = this.orchestrator.toast();
      if (!t || t.id === this.lastId) return;
      this.lastId = t.id;
      untracked(() => this.present(t));
    });
    // Time behind a level-up or badge overlay is not time to read.
    effect(() => {
      if (!this.overlays.current()) this.shownAt = Date.now();
    });
    // Leaving the lesson: a reward the learner had time to read in the card
    // goes with it; otherwise the toast shows it on the next page.
    effect(() => {
      if (this.inCard()) return;
      untracked(() => {
        if (!this.takenBy()) return;
        this.takenBy.set(null);
        if (Date.now() - this.shownAt >= CARD_READ_MS) this.hide();
      });
    });
    // Move focus into the celebration dialog when it opens.
    effect(() => {
      const btn = this.celBtn();
      if (btn) setTimeout(() => btn.nativeElement.focus(), 0);
    });
    // Surprise boost: hide the chip once it expires (one timeout, no ticker).
    effect(() => {
      const b = this.boost();
      untracked(() => this.scheduleBoostExpiry(b ? b.endsAt : null));
    });
    // League banner persists into the next route, then clears on the one after.
    effect(() => {
      if (this.banner()) this.bannerRoutes = 0;
    });
    const sub = this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => {
        if (!this.banner()) return;
        this.bannerRoutes += 1;
        if (this.bannerRoutes >= 2) this.orchestrator.dismissBanner();
      });
    // Boot: pick up a running boost; celebrate last week's promotion once.
    effect(() => {
      const user = this.auth.user();
      const online = this.network.online();
      if (!user || !online || this.bootChecked) return;
      this.bootChecked = true;
      untracked(() => void this.bootCheck());
    });
    inject(DestroyRef).onDestroy(() => {
      if (this.timer) clearTimeout(this.timer);
      if (this.boostTimer) clearTimeout(this.boostTimer);
      sub.unsubscribe();
    });
  }

  private async bootCheck(): Promise<void> {
    try {
      const s = await this.gamification.summary();
      if (s.surpriseBoost)
        this.orchestrator.setSurpriseBoost({
          value: s.surpriseBoost.value,
          endsAt: s.surpriseBoost.endsAt,
          target: s.surpriseBoost.target,
        });
    } catch {
      // Display nicety only.
    }
    try {
      const lw = await this.leagues.lastWeek();
      if (!lw?.promoted) return;
      const key = `${LEAGUE_CELEBRATED_KEY}:${this.auth.user()?.id ?? ''}`;
      let seen: string | null = null;
      try {
        // Per account (two learners can share a device); the bare key is
        // what older builds wrote.
        seen =
          localStorage.getItem(key) ??
          localStorage.getItem(LEAGUE_CELEBRATED_KEY);
      } catch {
        seen = null;
      }
      if (seen === lw.weekStart) return;
      try {
        localStorage.setItem(key, lw.weekStart);
      } catch {
        // Private mode: the celebration may repeat next boot — harmless.
      }
      void this.orchestrator.grant(leaguePromotionPayload(lw));
    } catch {
      // 404 before the rollover / leagues off — nothing to celebrate.
    }
  }

  private scheduleBoostExpiry(endsAt: string | null): void {
    if (this.boostTimer) clearTimeout(this.boostTimer);
    this.boostTimer = null;
    if (!endsAt) return;
    const arm = () => {
      const left = Date.parse(endsAt) - Date.now();
      if (left <= 0) {
        this.boostTimer = null;
        this.orchestrator.setSurpriseBoost(null);
        return;
      }
      // setTimeout caps at ~24.8 days: re-arm until endsAt really passed.
      this.boostTimer = setTimeout(arm, Math.min(left, 2_147_483_647));
    };
    arm();
  }

  private present(t: RewardToastEvent): void {
    this.trackRewardEvents(t);
    const visible =
      t.xp > 0 ||
      t.coins > 0 ||
      !!t.levelUp ||
      t.badges.length > 0 ||
      (t.quests ?? []).length > 0 ||
      !!t.streakMilestone ||
      !!t.leaguePromotion;
    if (!visible) return;
    this.shownAt = Date.now();
    this.takenBy.set(this.anchor.take(t));
    this.toast.set(t);
    this.telemetry.track('reward_celebration_shown', {
      kind: celebrationKind(t.kinds),
      reducedMotion: this.motion.reducedMotion(),
    });
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.toast.set(null), REWARD_TOAST_MS);
  }

  /** docs/10 §14 reward events, from the canonical server reward. */
  private trackRewardEvents(t: RewardToastEvent): void {
    if (t.levelUp)
      this.telemetry.track('level_up', { newLevel: t.levelUp.newLevel });
    for (const b of t.badges)
      this.telemetry.track('badge_unlocked', { badgeSlug: b.slug ?? b.id });
    for (const q of t.quests ?? [])
      this.telemetry.track('quest_complete', {
        questTemplateId: q.templateId ?? q.id,
        coins: q.coins,
        xp: q.xp,
      });
    const sc = t.streakChange;
    if (sc) {
      const props = {
        days: t.streakDays ?? 0,
        freezesLeft: t.freezesLeft ?? 0,
      };
      if (sc.restartedAfterLoss) this.telemetry.track('streak_lost', props);
      if (sc.freezesUsed > 0)
        this.telemetry.track('streak_freeze_used', {
          ...props,
          used: sc.freezesUsed,
        });
      if (sc.extended) this.telemetry.track('streak_extended', props);
    }
    if (t.streakMilestone)
      this.telemetry.track('streak_milestone', {
        days: t.streakMilestone.days,
        coins: t.streakMilestone.coins,
        xp: t.streakMilestone.xp,
      });
  }

  protected hide(): void {
    if (this.timer) clearTimeout(this.timer);
    this.toast.set(null);
  }

  protected dismiss(): void {
    this.overlays.dismiss();
  }

  /**
   * The one cue of the growth scene, as the pet changes. Under reduced motion
   * the scene opens on the new stage, so it waits out the lesson's phrase.
   */
  protected petGrew(): void {
    this.sound.playCue(
      'grow',
      this.motion.reducedMotion() ? {} : { delayMs: 0 },
    );
  }

  protected dismissBanner(): void {
    this.orchestrator.dismissBanner();
  }
}
