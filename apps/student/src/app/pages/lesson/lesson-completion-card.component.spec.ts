import { TestBed } from '@angular/core/testing';
import { provideI18n } from '@codify/i18n';
import { LessonCompletionCard } from './lesson-completion-card.component';

describe('LessonCompletionCard', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LessonCompletionCard],
      providers: [provideI18n()],
    }).compileComponents();
  });

  function render(inputs: Record<string, unknown>) {
    const fixture = TestBed.createComponent(LessonCompletionCard);
    for (const [k, v] of Object.entries(inputs)) {
      fixture.componentRef.setInput(k, v);
    }
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('completion card shows allDone illustration and score ring at scorePct', () => {
    const el = render({ xp: 20, coins: 5, scorePct: 80 });
    expect(
      el.querySelector('cdf-spot-illustration')?.getAttribute('data-scene'),
    ).toBe('allDone');
    const arc = el.querySelector('[data-testid=score-ring]') as SVGElement;
    const c = Number(arc.getAttribute('stroke-dasharray'));
    expect(Number(arc.getAttribute('stroke-dashoffset'))).toBeCloseTo(
      c * 0.2,
      5,
    );
    expect(el.querySelector('.lcc__pct')?.textContent?.trim()).toBe('80%');
  });

  it('compact row: illustration, ring, then status + rewards grouped', () => {
    const el = render({ xp: 20, coins: 5, scorePct: 100 });
    const kids = Array.from(el.children).map((c) =>
      c.classList.contains('lcc__ring')
        ? 'ring'
        : c.classList.contains('lcc__info')
          ? 'info'
          : c.tagName.toLowerCase(),
    );
    expect(kids).toEqual(['cdf-spot-illustration', 'ring', 'info']);
    const info = el.querySelector('.lcc__info')!;
    expect(info.querySelector('.lcc__status')).toBeTruthy();
    expect(info.querySelector('cdf-xp-badge')).toBeTruthy();
    expect(info.querySelector('cdf-coin-badge')).toBeTruthy();
    // Sized by CSS (56 px phone / 80 px tablet); the viewBox stays fixed.
    const svg = el.querySelector('.lcc__ring svg')!;
    expect(svg.getAttribute('viewBox')).toBe('0 0 80 80');
  });

  const pet = {
    key: 'gato',
    nickname: 'Bolt',
    names: { 'en-US': 'Cat', 'pt-BR': 'Gato' },
    art: {},
    stage: 'baby',
    xp: 125,
    gained: 10,
    stageStartXp: 0,
    nextStageXp: 500,
    grewFrom: null,
  };

  it('shows how far the pet grew, and a new stage', () => {
    const line = (p: unknown) =>
      render({ xp: 20, coins: 5, pet: p }).querySelector<HTMLElement>(
        '[data-testid=pet-growth]',
      );
    const grew = line(pet);
    expect(grew?.textContent).toContain('Bolt grew +10 XP · 375 to Young');
    expect(
      grew?.querySelector<HTMLElement>('.lcc__bar span')?.style.width,
    ).toBe('25%');
    expect(
      line({ ...pet, stage: 'teen', xp: 505, grewFrom: 'baby' })?.textContent,
    ).toContain('Bolt grew up! New stage: Young');
    // Offline or before the first pet: no line.
    expect(line(null)).toBeNull();
  });

  it('has no ring for reading lessons', () => {
    const el = render({ xp: 10, coins: 0 });
    expect(el.querySelector('[data-testid=score-ring]')).toBeNull();
  });

  const toast = {
    id: 1,
    kinds: ['quizPass'],
    xp: 30,
    coins: 5,
    multiplier: 2,
    parts: [],
    xpParts: [
      {
        source: 'PREMIUM_DEFAULT',
        value: 2,
        label: 'premium',
        labelKey: 'gamification.multiplier.premium',
      },
    ],
    coinParts: [],
    bonuses: [
      {
        source: 'QUIZ_PERFECT',
        xp: 10,
        coins: 0,
        labelKey: 'gamification.reward.bonus.quizPerfect',
      },
    ],
    coinsPooled: 4,
    petGrants: { invites: 1, treats: 0 },
    levelUp: { newLevel: 3 },
    badges: [{ id: 'b', name: 'First steps', icon: 'star' }],
    streakMilestone: null,
    quests: [{ id: 'q', title: 'Finish a lesson', xp: 0, coins: 5 }],
    microCelebration: null,
    surpriseBoost: { value: 2, endsAt: '' },
    replacesOverlays: false,
  };
  const kinds = (el: HTMLElement) =>
    Array.from(el.querySelectorAll('.lcc__lines li')).map((li) =>
      li.getAttribute('data-testid')?.replace('card-reward-', ''),
    );

  it('carries the lines of the toast it replaces, best news first', () => {
    const el = render({ xp: 30, coins: 5, reward: toast });
    expect(kinds(el)).toEqual([
      'quest',
      'pet-invite',
      'boost',
      'bonus',
      'pooled',
      'multipliers',
    ]);
    expect(
      el.querySelector('[data-testid=card-reward-more]')?.textContent?.trim(),
    ).toBe('+4 more');
  });

  it('reduced motion: the card has the level-up and badge lines too', () => {
    const el = render({
      xp: 30,
      coins: 5,
      reward: { ...toast, replacesOverlays: true },
    });
    expect(kinds(el).slice(0, 2)).toEqual(['level-up', 'badge']);
  });

  it('has no extra lines for a lesson finished earlier or offline', () => {
    const el = render({ xp: 30, coins: 5, queued: true });
    expect(el.querySelector('.lcc__lines')).toBeNull();
    expect(el.querySelector('[data-testid=card-reward-more]')).toBeNull();
  });
});
