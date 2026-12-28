import { LiveAnnouncer } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { I18nService, TranslatePipe } from '@codify/i18n';
import {
  EMBED_PROVIDER_LABELS,
  embedAspectRatioCss,
  embedSrcFor,
  type EmbedNode,
  type LessonRefActivation,
  type QuizAttrs,
  type VideoBlockNode,
} from '@codify/lesson-schema';
import { LessonRenderContext } from './lesson-render-context.js';
import { LessonQuizMatch, LessonQuizOrder } from './lesson-quiz-kinds.js';

let nextId = 0;

/**
 * Student-facing quiz block. Selections flow up through the render context
 * (`quizAnswersChange` on the renderer); a `quizResult` from the server
 * locks the inputs and shows per-question feedback + the explanation.
 */
@Component({
  selector: 'cdf-lesson-quiz',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe, LessonQuizMatch, LessonQuizOrder],
  template: `
    @let q = quiz();
    @let r = result();
    <fieldset
      class="cdf-quiz"
      [class.cdf-quiz--correct]="r?.correct === true"
      [class.cdf-quiz--incorrect]="r?.correct === false && !unanswered()"
      [class.cdf-quiz--checked]="!!check()"
      [class.cdf-quiz--checked-correct]="check()?.correct === true"
      [class.cdf-quiz--checked-wrong]="check()?.correct === false"
      [class.cdf-quiz--check-anim]="animateCheck()"
      [id]="'quiz-' + q.id"
      [attr.aria-describedby]="
        uid + '-hint' + (r || check() || nudge() ? ' ' + uid + '-feedback' : '')
      "
    >
      <legend class="cdf-quiz__question">{{ q.question }}</legend>
      <p class="cdf-quiz__hint" [id]="uid + '-hint'">
        @switch (q.kind) {
          @case ('match') {
            {{ 'ui.lesson.quiz.matchHint' | translate }}
          }
          @case ('order') {
            {{ 'ui.lesson.quiz.orderHint' | translate }}
          }
          @default {
            {{
              (q.kind === 'single'
                ? 'ui.lesson.quiz.singleHint'
                : 'ui.lesson.quiz.multiHint'
              ) | translate
            }}
          }
        }
      </p>
      @if (q.kind === 'match') {
        <cdf-lesson-quiz-match [quiz]="q" [result]="r" [locked]="locked()" />
      } @else if (q.kind === 'order') {
        <cdf-lesson-quiz-order [quiz]="q" [result]="r" [locked]="locked()" />
      } @else {
        <ul class="cdf-quiz__options">
          @for (opt of q.options; track opt.id) {
            <li
              class="cdf-quiz__option"
              [class.cdf-quiz__option--selected]="isSelected(opt.id)"
              [class.cdf-quiz__option--answer]="
                isAnswer(opt.id) || (!!r && r.correct && isSelected(opt.id))
              "
              [class.cdf-quiz__option--wrong]="
                !!r && !r.correct && isSelected(opt.id) && !isAnswer(opt.id)
              "
            >
              <label>
                <input
                  [type]="q.kind === 'single' ? 'radio' : 'checkbox'"
                  [name]="uid"
                  [value]="opt.id"
                  [checked]="isSelected(opt.id)"
                  [disabled]="locked()"
                  (change)="toggle(opt.id, $any($event.target).checked)"
                />
                <span class="cdf-quiz__text">{{ opt.text }}</span>
                @if (isAnswer(opt.id)) {
                  <span class="cdf-quiz__tag">{{
                    'ui.lesson.quiz.correctAnswer' | translate
                  }}</span>
                } @else if (!!r && isSelected(opt.id)) {
                  <span
                    class="cdf-quiz__tag"
                    [class.cdf-quiz__tag--wrong]="!r.correct"
                    >{{ 'ui.lesson.quiz.yourAnswer' | translate }}</span
                  >
                }
              </label>
            </li>
          }
        </ul>
      }
      @if (!r && !check() && canCheck()) {
        <button type="button" class="cdf-quiz__check" (click)="onCheck()">
          {{ 'ui.lesson.quiz.check' | translate }}
        </button>
      }
      <!-- Read out by announce(), not by a live region here. -->
      @if (!r && check(); as c) {
        <div class="cdf-quiz__feedback" [id]="uid + '-feedback'">
          <strong>{{ checkKey(c.correct) | translate }}</strong>
          @if (nudge(); as hint) {
            <p>{{ hint }}</p>
          }
        </div>
      } @else if (!r && nudge()) {
        <!-- Trying again: the hint stays in sight. -->
        <p class="cdf-quiz__feedback" [id]="uid + '-feedback'">
          {{ nudge() }}
        </p>
      }
      @if (r) {
        <!-- Not live: the page announces the score, not every question. -->
        <div class="cdf-quiz__feedback" [id]="uid + '-feedback'">
          <strong>{{
            (r.correct
              ? 'ui.lesson.quiz.correct'
              : unanswered()
                ? 'ui.lesson.quiz.notAnswered'
                : 'ui.lesson.quiz.notQuite'
            ) | translate
          }}</strong>
          @if (nudge(); as hint) {
            <p>{{ hint }}</p>
          }
          @if (r.explanation) {
            <p>{{ r.explanation }}</p>
          }
        </div>
      }
    </fieldset>
  `,
  styleUrl: './lesson-blocks.scss',
})
export class LessonQuiz {
  readonly quiz = input.required<QuizAttrs>();

  private readonly ctx = inject(LessonRenderContext);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly i18n = inject(I18nService);
  protected readonly uid = `cdf-quiz-${nextId++}`;

  protected readonly selected = computed(
    () => this.ctx.answers()[this.quiz().id] ?? [],
  );
  protected readonly result = computed(
    () =>
      this.ctx.result()?.perQuestion.find((p) => p.id === this.quiz().id) ??
      null,
  );
  /** Graded without an answer: added to the lesson after the learner passed. */
  protected readonly unanswered = computed(
    () => this.result() !== null && this.selected().length === 0,
  );
  protected readonly locked = computed(
    () =>
      this.ctx.disabled() ||
      this.ctx.result() !== null ||
      this.check() !== null,
  );
  /** Local per-question check outcome (no correct answer attached). */
  protected readonly check = computed(
    () => this.ctx.checks()[this.quiz().id] ?? null,
  );
  /** Answered wrong at least once, and not solved or revealed since. */
  private readonly missed = signal(false);
  /** The author's hint, while the learner can still use it. */
  protected readonly nudge = computed(() =>
    this.missed() ? (this.quiz().hint ?? null) : null,
  );
  /**
   * Pop / shake only for a check made while this block is on screen — a
   * check already present at first render (restored from storage, or the
   * block re-created) shows its state without replaying the animation.
   */
  protected readonly animateCheck = signal(false);
  protected readonly canCheck = computed(
    () =>
      this.ctx.checkEnabled() &&
      !this.ctx.disabled() &&
      this.selected().length > 0,
  );

  constructor() {
    let rendered = false;
    afterNextRender(() => (rendered = true));
    effect(() => {
      const check = this.check();
      untracked(() => {
        this.animateCheck.set(rendered && check !== null);
        if (rendered && check) this.announce(check.correct);
      });
    });
    effect(() => {
      const r = this.result();
      const last = r ?? this.check();
      if (!last) return;
      const over = last.correct || (r?.correctOptionIds ?? []).length > 0;
      this.missed.set(!over);
    });
  }

  protected checkKey(correct: boolean): string {
    return `ui.lesson.quiz.${correct ? 'checkCorrect' : 'checkWrong'}`;
  }

  /**
   * The options lock in the same moment, and TalkBack then skips a live
   * region that changes with them: the announcer waits a little.
   */
  private announce(correct: boolean): void {
    const hint = correct ? null : this.quiz().hint;
    const text = this.i18n.t(this.checkKey(correct));
    void this.announcer.announce(hint ? `${text}. ${hint}` : text, 'polite');
  }

  protected onCheck(): void {
    this.ctx.requestCheck(this.quiz().id);
  }

  protected isSelected(id: string): boolean {
    return this.selected().includes(id);
  }

  protected isAnswer(id: string): boolean {
    return this.result()?.correctOptionIds.includes(id) ?? false;
  }

  protected toggle(id: string, checked: boolean): void {
    if (this.locked()) return;
    const q = this.quiz();
    let next: string[];
    if (q.kind === 'single') next = checked ? [id] : [];
    else {
      const current = this.selected().filter((s) => s !== id);
      next = checked ? [...current, id] : current;
    }
    this.ctx.setAnswer(q.id, next);
  }
}

/**
 * Allowlisted embed. The iframe src is rebuilt by `embedSrcFor` from the
 * provider + parsed ids (never the stored URL), sandboxed, lazy-loaded.
 */
@Component({
  selector: 'cdf-lesson-embed',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  template: `
    @let n = node();
    <figure class="cdf-embed" [attr.data-provider]="n.attrs.provider">
      @if (safeSrc(); as src) {
        <div class="cdf-embed__frame" [style.aspect-ratio]="ratio()">
          <iframe
            [src]="src"
            [title]="n.attrs.title"
            loading="lazy"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox allow-forms"
            allow="fullscreen; picture-in-picture; encrypted-media; clipboard-write"
            referrerpolicy="strict-origin-when-cross-origin"
            allowfullscreen
          ></iframe>
        </div>
        <figcaption class="cdf-embed__caption">
          {{ n.attrs.title }} · {{ providerLabel() }}
          @if (n.attrs.meta?.authorName; as author) {
            · {{ 'ui.lesson.embed.by' | translate: { author } }}
          }
        </figcaption>
      } @else {
        <p class="cdf-embed__unavailable" role="note">
          This embedded content is unavailable.
        </p>
      }
    </figure>
  `,
  styleUrl: './lesson-blocks.scss',
})
export class LessonEmbed {
  readonly node = input.required<EmbedNode>();
  private readonly sanitizer = inject(DomSanitizer);

  /** Canonical src (exposed for tests). */
  readonly src = computed(() =>
    embedSrcFor(this.node().attrs.provider, this.node().attrs.url),
  );
  protected readonly safeSrc = computed(() => {
    const src = this.src();
    // Safe: `src` is built from an allowlisted https host + validated ids.
    return src ? this.sanitizer.bypassSecurityTrustResourceUrl(src) : null;
  });
  protected readonly providerLabel = computed(
    () =>
      EMBED_PROVIDER_LABELS[this.node().attrs.provider] ??
      this.node().attrs.provider,
  );
  /** CSS aspect-ratio from `attrs.aspectRatio` (default 16 / 9). */
  protected readonly ratio = computed(() =>
    embedAspectRatioCss(this.node().attrs.aspectRatio),
  );
}

/**
 * Video block (docs/06 §2–3). Hosted video lands with the Cloudflare Stream
 * pipeline; until then every video block renders this "coming soon"
 * placeholder with its title and caption.
 */
@Component({
  selector: 'cdf-lesson-video',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslatePipe],
  template: `
    @let a = node().attrs;
    <figure class="cdf-video" role="group" [attr.aria-labelledby]="uid">
      <div class="cdf-video__frame">
        <svg
          class="cdf-video__icon"
          viewBox="0 0 24 24"
          width="40"
          height="40"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M4 5h11a2 2 0 0 1 2 2v2.4l4-2.4v10l-4-2.4V17a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"
          />
        </svg>
        <p class="cdf-video__soon">
          {{ 'ui.lesson.video.comingSoon' | translate }}
        </p>
      </div>
      <figcaption class="cdf-video__caption">
        <strong [id]="uid">{{ a.title }}</strong>
        @if (a.caption) {
          <span>{{ a.caption }}</span>
        }
      </figcaption>
    </figure>
  `,
  styleUrl: './lesson-blocks.scss',
})
export class LessonVideo {
  readonly node = input.required<VideoBlockNode>();
  protected readonly uid = `cdf-video-${nextId++}`;
}

const REF_COPY: Record<
  LessonRefActivation['kind'],
  { label: string; cta: string; text: string }
> = {
  exercise: {
    label: 'Code exercise',
    cta: 'Start exercise',
    text: 'Write code and run the tests.',
  },
  aiPrompt: {
    label: 'AI prompt',
    cta: 'Start prompt task',
    text: 'Answer the prompt; it is graded with a rubric.',
  },
  scenario: {
    label: 'Scenario',
    cta: 'Start scenario',
    text: 'Make choices in a branching scenario.',
  },
};

/**
 * Ref block: renders the app's `cdfLessonRef` template (to mount a runner)
 * or a labeled card whose button emits `refActivate`.
 */
@Component({
  selector: 'cdf-lesson-ref',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet],
  template: `
    @if (ctx.refTemplate(); as tpl) {
      <ng-container
        *ngTemplateOutlet="
          tpl;
          context: { $implicit: ref(), activate: activate }
        "
      />
    } @else {
      <section
        class="cdf-ref-card"
        [attr.data-kind]="ref().kind"
        [attr.aria-labelledby]="uid"
      >
        <div class="cdf-ref-card__body">
          <h3 class="cdf-ref-card__title" [id]="uid">{{ copy().label }}</h3>
          <p class="cdf-ref-card__text">{{ copy().text }}</p>
        </div>
        <button
          type="button"
          class="cdf-ref-card__cta"
          [disabled]="ctx.disabled()"
          (click)="activate()"
        >
          {{ copy().cta }}
        </button>
      </section>
    }
  `,
  styleUrl: './lesson-blocks.scss',
})
export class LessonRef {
  readonly ref = input.required<LessonRefActivation>();
  protected readonly ctx = inject(LessonRenderContext);
  protected readonly uid = `cdf-ref-${nextId++}`;
  protected readonly copy = computed(() => REF_COPY[this.ref().kind]);
  protected readonly activate = (): void => this.ctx.activateRef(this.ref());
}
