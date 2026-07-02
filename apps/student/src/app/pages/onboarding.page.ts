import { Component, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent } from '@ionic/angular/standalone';
import {
  OnboardingCarousel, type OnboardingSlide,
  InterestPicker, type InterestTopic,
  SkillLevelStep, type StartingLevel,
  DailyGoalStep,
  NotificationOptInStep,
  AppButton,
  ICON_NAMES,
} from '@codify/ui-ionic';
import { MeClient, CategoriesClient } from '@codify/api-client';
import { OnboardingStateService } from '../onboarding/onboarding-state.service.js';
import { NativePlatformService } from '../native/native-platform.service.js';

type Step = 'intro' | 'interests' | 'level' | 'goal' | 'notif';
const ORDER: Step[] = ['intro', 'interests', 'level', 'goal', 'notif'];

const SLIDES: OnboardingSlide[] = [
  { id: 's1', title: 'Learn by doing', body: 'Short lessons and real exercises, every day.', icon: 'rocket' },
  { id: 's2', title: 'Build a streak', body: 'Keep your daily streak alive and watch it grow.', icon: 'flame' },
  { id: 's3', title: 'Earn rewards', body: 'XP, coins, badges and a weekly league.', icon: 'trophy' },
];

@Component({
  selector: 'cdf-onboarding-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    IonContent, OnboardingCarousel, InterestPicker, SkillLevelStep,
    DailyGoalStep, NotificationOptInStep, AppButton,
  ],
  template: `
    <ion-content class="cdf-onb">
      <div class="cdf-onb__frame">
        @if (step() !== 'intro') {
        <div class="cdf-onb__prog" aria-hidden="true"><i [style.width.%]="progressPct()"></i></div>
        }

        @switch (step()) {
          @case ('intro') {
            <cdf-onboarding-carousel [slides]="slides" (skipped)="go('interests')" (completed)="go('interests')" />
          }
          @case ('interests') {
            <h2 class="cdf-onb__h">What do you want to learn?</h2>
            <p class="cdf-onb__sub">Pick a few — we'll tailor your recommendations.</p>
            <cdf-interest-picker [topics]="topics()" [selected]="interests()" (selectedChange)="setInterests($event)" />
            <cdf-app-button kind="primary" size="lg" (buttonClick)="go('level')">Continue</cdf-app-button>
          }
          @case ('level') {
            <h2 class="cdf-onb__h">How much experience?</h2>
            <cdf-skill-level-step [value]="level()" (valueChange)="setLevel($event)" />
            <cdf-app-button kind="primary" size="lg" (buttonClick)="go('goal')">Continue</cdf-app-button>
          }
          @case ('goal') {
            <h2 class="cdf-onb__h">Set your daily goal</h2>
            <p class="cdf-onb__sub">Change it anytime in Settings.</p>
            <cdf-daily-goal-step [value]="goal()" (valueChange)="setGoal($event)" />
            <cdf-app-button kind="primary" size="lg" (buttonClick)="go('notif')">Commit</cdf-app-button>
          }
          @case ('notif') {
            <cdf-notification-opt-in-step (enabled)="submit(true)" (dismissed)="submit(false)" />
          }
        }
      </div>
    </ion-content>
  `,
  styleUrl: './onboarding.page.scss',
})
export class OnboardingPage {
  private readonly meClient = inject(MeClient);
  private readonly categories = inject(CategoriesClient);
  private readonly state = inject(OnboardingStateService);
  private readonly native = inject(NativePlatformService);
  private readonly router = inject(Router);

  protected readonly slides = SLIDES;
  protected readonly step = signal<Step>('intro');
  protected readonly topics = signal<InterestTopic[]>([]);
  protected readonly interests = signal<string[]>([]);
  protected readonly level = signal<StartingLevel>('NEW');
  protected readonly goal = signal<number>(20);
  private busy = false;

  constructor() {
    void this.loadTopics();
  }

  private async loadTopics(): Promise<void> {
    try {
      const list = await this.categories.featured();
      this.topics.set(list.map((c) => ({
        slug: c.slug,
        name: c.name,
        iconName: (c.iconName && (ICON_NAMES as readonly string[]).includes(c.iconName)
          ? c.iconName
          : 'sparkles') as InterestTopic['iconName'],
      })));
    } catch {
      this.topics.set([]);
    }
  }

  protected progressPct(): number {
    return (ORDER.indexOf(this.step()) / (ORDER.length - 1)) * 100;
  }

  go(step: Step): void { this.step.set(step); }
  setInterests(v: string[]): void { this.interests.set(v); }
  setLevel(v: StartingLevel): void { this.level.set(v); }
  setGoal(v: number): void { this.goal.set(v); }

  async submit(pushConsent: boolean): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.meClient.submitOnboarding({
        dailyXpGoal: this.goal() as 10 | 20 | 30 | 50,
        startingLevel: this.level(),
        interests: this.interests(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        pushConsent,
      });
      this.state.markOnboarded();
      if (pushConsent) await this.native.registerForPush();
      await this.router.navigateByUrl('/today');
    } finally {
      this.busy = false;
    }
  }
}
