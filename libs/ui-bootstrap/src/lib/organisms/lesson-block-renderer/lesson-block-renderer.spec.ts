import { LiveAnnouncer } from '@angular/cdk/a11y';
import { Component, input, signal, type Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { I18nService, provideI18n } from '@codify/i18n';
import {
  gradeQuiz,
  kitchenSinkLessonDoc,
  orderAnswerTokens,
  stripQuizAnswers,
  LESSON_DOC_VERSION,
  type LessonDoc,
  type LessonRefActivation,
  type QuizAnswers,
} from '@codify/lesson-schema';
import { LessonBlockRenderer } from './lesson-block-renderer.js';
import {
  LESSON_IMAGE_RESOLVER,
  LESSON_BLOCK_RENDERER,
  LessonRefSlot,
  type LessonQuizResult,
} from './lesson-render-context.js';

@Component({
  selector: 'cdf-test-host',
  imports: [LessonBlockRenderer, LessonRefSlot],
  template: `
    <cdf-lesson-block-renderer
      [doc]="doc()"
      [(quizAnswers)]="answers"
      [quizResult]="result()"
      [checkEnabled]="checkEnabled()"
      [quizChecks]="checks()"
      (quizCheck)="checked.push($event)"
      (refActivate)="activated.push($event)"
    >
      @if (useSlot()) {
        <ng-template cdfLessonRef let-ref let-activate="activate">
          <button class="runner" type="button" (click)="activate()">
            Runner {{ ref.kind }} {{ ref.id }}
          </button>
        </ng-template>
      }
    </cdf-lesson-block-renderer>
  `,
})
class TestHost {
  readonly doc = signal<LessonDoc | null>(
    stripQuizAnswers(kitchenSinkLessonDoc()),
  );
  readonly result = signal<LessonQuizResult | null>(null);
  readonly useSlot = signal(false);
  readonly checkEnabled = signal(false);
  readonly checks = signal<Record<string, { correct: boolean }>>({});
  checked: string[] = [];
  answers: QuizAnswers = {};
  activated: LessonRefActivation[] = [];
}

async function mount(providers: unknown[] = []): Promise<{
  fixture: ComponentFixture<TestHost>;
  host: TestHost;
  el: HTMLElement;
}> {
  await TestBed.configureTestingModule({
    imports: [TestHost],
    providers: [provideI18n(), ...(providers as never[])],
  }).compileComponents();
  await TestBed.inject(I18nService).setLocale('en-US');
  const fixture = TestBed.createComponent(TestHost);
  fixture.detectChanges();
  await fixture.whenStable();
  return {
    fixture,
    host: fixture.componentInstance,
    el: fixture.nativeElement as HTMLElement,
  };
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

describe('LessonBlockRenderer', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('renders every block type of the kitchen-sink doc', async () => {
    const { el } = await mount();
    expect(el.querySelector('h2#every-block-once')?.textContent).toBe(
      'Every block, once',
    );
    expect(el.querySelector('h3')?.textContent).toBe('Lists');
    expect(el.querySelector('p strong')?.textContent).toBe('bold');
    expect(el.querySelector('p mark')?.textContent).toBe('highlight');
    expect(el.querySelectorAll('p kbd')).toHaveLength(2);
    expect(el.querySelector('p br')).toBeTruthy();
    expect(el.querySelector('ul li ol li')?.textContent).toContain(
      'Nested numbered item',
    );
    expect(el.querySelector('ol[start="3"]')).toBeTruthy();
    expect(el.querySelector('blockquote')?.textContent).toContain(
      'Programs must be written',
    );
    const callout = el.querySelector('.cdf-callout[data-callout="tip"]');
    expect(callout?.getAttribute('role')).toBe('note');
    expect(callout?.querySelector('li')).toBeTruthy();
    expect(
      el.querySelector('pre code.language-typescript')?.textContent,
    ).toContain('function greet');
    expect(el.querySelector('hr')).toBeTruthy();
    expect(el.querySelectorAll('cdf-lesson-quiz')).toHaveLength(4);
    expect(el.querySelector('.cdf-video__soon')?.textContent).toContain(
      'Video coming soon',
    );
    expect(el.querySelectorAll('cdf-lesson-ref')).toHaveLength(3);
  });

  it('renders links safely', async () => {
    const { el } = await mount();
    const external = el.querySelector<HTMLAnchorElement>(
      'a[href="https://angular.dev"]',
    );
    expect(external?.getAttribute('target')).toBe('_blank');
    expect(external?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(el.querySelector('a[href="#quiz"]')?.hasAttribute('target')).toBe(
      false,
    );
  });

  it('drops javascript: links and data: images even if they reach the renderer', async () => {
    const { fixture, host, el } = await mount();
    host.doc.set({
      type: 'doc',
      version: LESSON_DOC_VERSION,
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'click',
              marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
            },
          ],
        },
        {
          type: 'image',
          attrs: { src: 'data:image/svg+xml,<svg/>', alt: 'x' },
        },
      ],
    });
    await settle(fixture);
    expect(el.querySelector('a')).toBeNull();
    expect(el.querySelector('p')?.textContent).toBe('click');
    expect(el.querySelector('figure img')).toBeNull();
  });

  describe('images', () => {
    it('renders lazy images with alt text and caption', async () => {
      const { el } = await mount();
      const img = el.querySelector<HTMLImageElement>('figure.cdf-figure img');
      expect(img?.getAttribute('alt')).toBe('Diagram of the component tree');
      expect(img?.getAttribute('loading')).toBe('lazy');
      expect(img?.getAttribute('src')).toBe(
        'https://cdn.codify.app/img/0192f3a4-sample',
      );
      expect(
        el.querySelector('figure.cdf-figure')?.getAttribute('data-width'),
      ).toBe('wide');
      expect(
        el.querySelector('figure.cdf-figure figcaption')?.textContent,
      ).toContain('component tree');
    });

    it('renders a stored local copy through LESSON_IMAGE_RESOLVER (reactively)', async () => {
      const local = signal<string | null>(null);
      const resolve = jest.fn((src: string) =>
        src.startsWith('https://cdn.codify.app/') ? local() : null,
      );
      const { fixture, el } = await mount([
        { provide: LESSON_IMAGE_RESOLVER, useValue: { resolve } },
      ]);
      const img = () =>
        el.querySelector<HTMLImageElement>('figure.cdf-figure img');
      expect(img()?.getAttribute('src')).toBe(
        'https://cdn.codify.app/img/0192f3a4-sample',
      );
      local.set('capacitor://localhost/_capacitor_file_/data/a.png');
      await settle(fixture);
      expect(img()?.getAttribute('src')).toBe(
        'capacitor://localhost/_capacitor_file_/data/a.png',
      );
      // Only allowlisted authored srcs ever reach the resolver.
      expect(resolve).not.toHaveBeenCalledWith(
        expect.stringMatching(/^(data|javascript):/),
      );
    });
  });

  describe('embeds', () => {
    it('renders a sandboxed iframe with the canonical allowlisted src', async () => {
      const { el } = await mount();
      const iframe = el.querySelector<HTMLIFrameElement>('.cdf-embed iframe');
      expect(iframe?.getAttribute('src')).toBe(
        'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ',
      );
      expect(iframe?.getAttribute('sandbox')).toContain('allow-scripts');
      expect(iframe?.getAttribute('sandbox')).not.toContain(
        'allow-top-navigation',
      );
      expect(iframe?.getAttribute('title')).toBe('Intro video');
      expect(iframe?.getAttribute('loading')).toBe('lazy');
    });

    it('never renders an iframe for a URL outside the provider allowlist', async () => {
      const { fixture, host, el } = await mount();
      host.doc.set({
        type: 'doc',
        version: 1,
        content: [
          {
            type: 'embed',
            attrs: {
              provider: 'youtube',
              url: 'https://evil.example/watch?v=dQw4w9WgXcQ',
              title: 'x',
            },
          },
        ],
      });
      await settle(fixture);
      expect(el.querySelector('iframe')).toBeNull();
      expect(el.querySelector('.cdf-embed__unavailable')).toBeTruthy();
    });
  });

  describe('tables', () => {
    it('renders a header row with column scopes inside a focusable scroll region', async () => {
      const { el } = await mount();
      const region = el.querySelector('.cdf-table-wrap');
      expect(region?.getAttribute('role')).toBe('region');
      expect(region?.getAttribute('tabindex')).toBe('0');
      const ths = el.querySelectorAll('table thead th');
      expect(Array.from(ths).map((t) => t.getAttribute('scope'))).toEqual([
        'col',
        'col',
      ]);
      expect(el.querySelector('table tbody td code')?.textContent).toBe(
        'signal()',
      );
    });
  });

  describe('quizzes', () => {
    it('emits quizAnswersChange as the student selects options', async () => {
      const { fixture, host, el } = await mount();
      const quiz = el.querySelector<HTMLElement>('#quiz-quiz')!;
      expect(quiz.querySelector('legend')?.textContent).toContain(
        'writable signal',
      );
      const radios = quiz.querySelectorAll<HTMLInputElement>(
        'input[type="radio"]',
      );
      expect(radios).toHaveLength(3);
      radios[1].click();
      await settle(fixture);
      expect(host.answers).toEqual({ quiz: ['b'] });
      radios[0].click();
      await settle(fixture);
      expect(host.answers).toEqual({ quiz: ['a'] });

      const boxes = el.querySelectorAll<HTMLInputElement>(
        '#quiz-q2 input[type="checkbox"]',
      );
      boxes[0].click();
      boxes[1].click();
      await settle(fixture);
      expect(host.answers).toEqual({ quiz: ['a'], q2: ['a', 'b'] });
    });

    it('shows per-question feedback from quizResult and locks the inputs', async () => {
      const { fixture, host, el } = await mount();
      const graded = gradeQuiz(kitchenSinkLessonDoc(), {
        quiz: ['b'],
        q2: ['a', 'b'],
      });
      host.answers = { quiz: ['b'], q2: ['a', 'b'] };
      host.result.set(graded);
      await settle(fixture);

      const first = el.querySelector<HTMLElement>('#quiz-quiz')!;
      expect(first.classList).toContain('cdf-quiz--incorrect');
      expect(first.querySelector('.cdf-quiz__feedback')?.textContent).toContain(
        'Not quite.',
      );
      expect(first.querySelector('.cdf-quiz__feedback')?.textContent).toContain(
        'computed() is read-only',
      );
      expect(
        first.querySelector('.cdf-quiz__option--answer')?.textContent,
      ).toContain('signal()');
      expect(
        first.querySelector('.cdf-quiz__option--wrong')?.textContent,
      ).toContain('computed()');
      expect(
        Array.from(first.querySelectorAll('input')).every(
          (i) => (i as HTMLInputElement).disabled,
        ),
      ).toBe(true);

      const second = el.querySelector<HTMLElement>('#quiz-q2')!;
      expect(second.classList).toContain('cdf-quiz--correct');
      expect(
        second.querySelector('.cdf-quiz__feedback')?.textContent,
      ).toContain('Correct!');
    });

    it('does not reveal answers before grading (stripped doc)', async () => {
      const { el } = await mount();
      expect(el.querySelector('.cdf-quiz__option--answer')).toBeNull();
      expect(el.textContent).not.toContain('computed() is read-only');
    });
  });

  describe('code blocks', () => {
    it('numbers lines, emphasises highlightLines and highlights lazily', async () => {
      const { fixture, el } = await mount();
      const lines = el.querySelectorAll('.cdf-code__line');
      expect(lines).toHaveLength(3);
      expect(lines[1].classList).toContain('cdf-code__line--hl');
      expect(lines[0].querySelector('.cdf-code__ln')?.textContent).toBe('1');
      expect(
        lines[0].querySelector('.cdf-code__ln')?.getAttribute('aria-hidden'),
      ).toBe('true');
      // The highlight.js chunk loads on first use.
      await new Promise((r) => setTimeout(r, 50));
      await settle(fixture);
      expect(el.querySelector('.cdf-code .hljs-keyword')?.textContent).toBe(
        'function',
      );
      expect(el.querySelector('.cdf-code-block__lang')?.textContent).toContain(
        'TypeScript',
      );
    });

    it('copies the source with an announced, translated result', async () => {
      const writeText = jest.fn(async () => undefined);
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText },
        configurable: true,
      });
      const { fixture, el } = await mount();
      const button = el.querySelector<HTMLButtonElement>(
        '.cdf-code-block__copy',
      )!;
      expect(button.textContent?.trim()).toBe('Copy');
      button.click();
      await new Promise((r) => setTimeout(r));
      await settle(fixture);
      expect(writeText).toHaveBeenCalledWith(
        expect.stringContaining('function greet(name: string)'),
      );
      expect(button.textContent?.trim()).toBe('Copied');
      expect(
        el.querySelector('.cdf-code-block [role="status"]')?.textContent,
      ).toContain('copied');
    });

    it('hides the copy button when copyable is false', async () => {
      const { fixture, host, el } = await mount();
      host.doc.set({
        type: 'doc',
        version: 1,
        content: [
          {
            type: 'codeBlock',
            attrs: { language: 'bogus', copyable: false },
            content: [{ type: 'text', text: '<b>x</b>' }],
          },
        ],
      });
      await settle(fixture);
      expect(el.querySelector('.cdf-code-block__copy')).toBeNull();
      // Unknown language → escaped plain text, never markup.
      expect(el.querySelector('.cdf-code b')).toBeNull();
      expect(el.querySelector('.cdf-code')?.textContent).toContain('<b>x</b>');
    });
  });

  describe('per-question check', () => {
    const checkBtn = (el: HTMLElement, id: string) =>
      el.querySelector<HTMLButtonElement>(`#quiz-${id} .cdf-quiz__check`);

    it('shows Check only when answered and checkEnabled', async () => {
      const { fixture, host, el } = await mount();
      host.answers = { quiz: ['a'] };
      await settle(fixture);
      expect(checkBtn(el, 'quiz')).toBeNull();

      host.checkEnabled.set(true);
      host.answers = { quiz: ['a'] };
      await settle(fixture);
      el.querySelector<HTMLInputElement>('#quiz-quiz input')!.click();
      await settle(fixture);
      expect(checkBtn(el, 'quiz')?.textContent).toContain('Check');
      expect(checkBtn(el, 'q2')).toBeNull();
    });

    it('emits quizCheck with the quiz id', async () => {
      const { fixture, host, el } = await mount();
      host.checkEnabled.set(true);
      await settle(fixture);
      el.querySelector<HTMLInputElement>('#quiz-quiz input')!.click();
      await settle(fixture);
      checkBtn(el, 'quiz')!.click();
      expect(host.checked).toEqual(['quiz']);
    });

    it('locks inputs and shows the wrong message without any "Correct answer" tag when checked wrong', async () => {
      const { fixture, host, el } = await mount();
      host.checkEnabled.set(true);
      await settle(fixture);
      el.querySelector<HTMLInputElement>('#quiz-quiz input')!.click();
      host.checks.set({ quiz: { correct: false } });
      await settle(fixture);
      const q = el.querySelector<HTMLElement>('#quiz-quiz')!;
      expect(q.classList).toContain('cdf-quiz--checked');
      expect(q.classList).toContain('cdf-quiz--checked-wrong');
      expect(q.querySelector('.cdf-quiz__feedback')?.textContent).toContain(
        'Not quite — keep going',
      );
      expect(
        Array.from(q.querySelectorAll('input')).every((i) => i.disabled),
      ).toBe(true);
      expect(checkBtn(el, 'quiz')).toBeNull();
      expect(q.querySelector('.cdf-quiz__tag')).toBeNull();
      expect(q.querySelector('.cdf-quiz__option--answer')).toBeNull();
      expect(q.textContent).not.toContain('Correct answer');
    });

    it('reads a check and its hint out, but not one that was already there', async () => {
      const { fixture, host } = await mount();
      const say = jest.spyOn(TestBed.inject(LiveAnnouncer), 'announce');
      host.checkEnabled.set(true);
      await settle(fixture);
      expect(say).not.toHaveBeenCalled();
      host.checks.set({ quiz: { correct: false } });
      await settle(fixture);
      expect(say).toHaveBeenCalledTimes(1);
      expect(say.mock.calls[0][0]).toContain('Not quite');
    });

    it('shows the correct message when checked correct', async () => {
      const { fixture, host, el } = await mount();
      host.checkEnabled.set(true);
      host.checks.set({ quiz: { correct: true } });
      await settle(fixture);
      const q = el.querySelector<HTMLElement>('#quiz-quiz')!;
      expect(q.classList).toContain('cdf-quiz--checked-correct');
      expect(q.querySelector('.cdf-quiz__feedback')?.textContent).toContain(
        'Correct!',
      );
    });

    it('match/order kinds are locked when checked', async () => {
      const { fixture, host, el } = await mount();
      host.checkEnabled.set(true);
      host.checks.set({ q3: { correct: false }, q4: { correct: false } });
      await settle(fixture);
      const sel = el.querySelectorAll<HTMLSelectElement>('#quiz-q3 select');
      expect(sel.length).toBeGreaterThan(0);
      expect(Array.from(sel).every((s) => s.disabled)).toBe(true);
      const moves = el.querySelectorAll<HTMLButtonElement>(
        '#quiz-q4 .cdf-quiz__move',
      );
      expect(moves.length).toBeGreaterThan(0);
      expect(Array.from(moves).every((b) => b.disabled)).toBe(true);
      expect(el.querySelector('#quiz-q3 .cdf-quiz__tag')).toBeNull();
      expect(el.querySelector('#quiz-q4 .cdf-quiz__option--answer')).toBeNull();
    });
  });

  describe('hints', () => {
    const HINT = 'Which one gives you a set() method?';
    const wrong = {
      scorePct: 0,
      passed: false,
      perQuestion: [
        { id: 'quiz', correct: false, correctOptionIds: [], explanation: null },
      ],
    };
    const shown = (el: HTMLElement) =>
      el.querySelector('#quiz-quiz')?.textContent?.includes(HINT) ?? false;

    it('shows after a wrong check and stays while retrying', async () => {
      const { fixture, host, el } = await mount();
      expect(shown(el)).toBe(false);
      host.checks.set({ quiz: { correct: false } });
      await settle(fixture);
      expect(shown(el)).toBe(true);
      host.checks.set({});
      await settle(fixture);
      expect(shown(el)).toBe(true);
      host.checks.set({ quiz: { correct: true } });
      await settle(fixture);
      expect(shown(el)).toBe(false);
    });

    it('never shows after a right check', async () => {
      const { fixture, host, el } = await mount();
      host.checks.set({ quiz: { correct: true } });
      await settle(fixture);
      expect(shown(el)).toBe(false);
    });

    it('shows with a failed result, not once the answer is revealed', async () => {
      const { fixture, host, el } = await mount();
      host.result.set(wrong);
      await settle(fixture);
      expect(shown(el)).toBe(true);
      host.result.set(
        gradeQuiz(kitchenSinkLessonDoc(), { quiz: ['b'], q2: ['a'] }),
      );
      await settle(fixture);
      expect(shown(el)).toBe(false);
      host.result.set(null);
      await settle(fixture);
      expect(shown(el)).toBe(false);
    });
  });

  describe('match and order quizzes', () => {
    it('pairs with selects and reports only a complete match', async () => {
      const { fixture, host, el } = await mount();
      const selects = el.querySelectorAll<HTMLSelectElement>('#quiz-q3 select');
      expect(selects).toHaveLength(3);
      expect(el.querySelector('#quiz-q3 label')?.getAttribute('for')).toBe(
        selects[0].id,
      );
      const choose = (i: number, value: string) => {
        selects[i].value = value;
        selects[i].dispatchEvent(new Event('change'));
      };
      choose(0, 'x');
      choose(1, 'y');
      await settle(fixture);
      expect(host.answers['q3'] ?? []).toEqual([]);
      choose(2, 'z');
      await settle(fixture);
      expect(host.answers['q3']).toEqual(['a:x', 'b:y', 'c:z']);
    });

    it('reorders with move buttons, keeps focus and announces', async () => {
      const { fixture, host, el } = await mount();
      const items = () =>
        Array.from(el.querySelectorAll('#quiz-q4 .cdf-quiz__order-item')).map(
          (li) => li.querySelector('.cdf-quiz__text')?.textContent?.trim(),
        );
      const before = items();
      expect(before).toHaveLength(3);
      const firstDown = el.querySelector<HTMLButtonElement>(
        '#quiz-q4 .cdf-quiz__order-item .cdf-quiz__move:last-child',
      )!;
      expect(firstDown.getAttribute('aria-label')).toMatch(/^Move “.+” down$/);
      firstDown.click();
      await settle(fixture);
      expect(items()).toEqual([before[1], before[0], before[2]]);
      expect(host.answers['q4']).toHaveLength(3);
      expect(host.answers['q4'][0]).toMatch(/^0:/);
      expect(
        el.querySelector('#quiz-q4 [role="status"]')?.textContent,
      ).toContain('is now 2 of 3');
      await new Promise((r) => setTimeout(r, 20));
      expect(
        (document.activeElement as HTMLElement)?.getAttribute('aria-label'),
      ).toBe(`Move “${before[0]}” down`);
    });

    it('order: a retry keeps the arrangement, an empty answer starts over', async () => {
      const { fixture, host, el } = await mount();
      const items = () =>
        Array.from(el.querySelectorAll('#quiz-q4 .cdf-quiz__order-item')).map(
          (li) => li.querySelector('.cdf-quiz__text')?.textContent?.trim(),
        );
      const set = async (answers: QuizAnswers) => {
        host.answers = answers;
        fixture.changeDetectorRef.markForCheck();
        await settle(fixture);
        return items();
      };
      const delivered = items();
      const solved = await set({ q4: orderAnswerTokens(['c', 'a', 'b']) });
      expect(solved).not.toEqual(delivered);
      expect(await set({})).toEqual(solved);
      expect(await set({ q4: [] })).toEqual(delivered);
    });

    it('a question never answered is neutral, not wrong', async () => {
      const { fixture, host, el } = await mount();
      host.result.set(gradeQuiz(kitchenSinkLessonDoc(), {}));
      await settle(fixture);
      for (const id of ['q3', 'q4']) {
        const q = el.querySelector(`#quiz-${id}`)!;
        expect(q.textContent).toContain('Not answered');
        expect(q.querySelector('.cdf-quiz__option--wrong')).toBeNull();
      }
    });

    it('shows the revealed correct order and pairs after grading', async () => {
      const { fixture, host, el } = await mount();
      host.result.set(
        gradeQuiz(kitchenSinkLessonDoc(), {
          q3: ['a:y', 'b:x', 'c:z'],
          q4: orderAnswerTokens(['a', 'b', 'c']),
        }),
      );
      await settle(fixture);
      const match = el.querySelector('#quiz-q3')!;
      expect(match.textContent).toContain('Correct answer: Writable state');
      expect(
        Array.from(match.querySelectorAll('select')).every((s) => s.disabled),
      ).toBe(true);
      expect(el.querySelector('#quiz-q4')?.classList).toContain(
        'cdf-quiz--correct',
      );
    });
  });

  describe('embeds — round 3', () => {
    it('applies aspectRatio and renders StackBlitz / Figma from rebuilt srcs', async () => {
      const { fixture, host, el } = await mount();
      host.doc.set({
        type: 'doc',
        version: 1,
        content: [
          {
            type: 'embed',
            attrs: {
              provider: 'stackblitz',
              url: 'https://stackblitz.com/edit/demo',
              title: 'Demo',
              aspectRatio: '4:3',
              meta: { authorName: 'Ana' },
            },
          },
          {
            type: 'embed',
            attrs: {
              provider: 'figma',
              url: 'https://www.figma.com/file/AbCdEfGhIjKlMnOpQrStUv/x',
              title: 'Design',
            },
          },
        ],
      });
      await settle(fixture);
      const frames = el.querySelectorAll<HTMLElement>('.cdf-embed__frame');
      expect(frames[0].style.aspectRatio).toBe('4 / 3');
      expect(frames[1].style.aspectRatio).toBe('16 / 9');
      const srcs = Array.from(el.querySelectorAll('iframe')).map((f) =>
        f.getAttribute('src'),
      );
      expect(srcs[0]).toBe('https://stackblitz.com/edit/demo?embed=1');
      expect(srcs[1]).toMatch(/^https:\/\/www\.figma\.com\/embed\?/);
      expect(el.querySelector('.cdf-embed__caption')?.textContent).toContain(
        'by Ana',
      );
    });
  });

  it('aligns images', async () => {
    const { el } = await mount();
    expect(
      el.querySelector('figure.cdf-figure')?.getAttribute('data-align'),
    ).toBe('center');
  });

  describe('ref blocks', () => {
    it('renders labeled cards that emit refActivate', async () => {
      const { fixture, host, el } = await mount();
      const cards = el.querySelectorAll<HTMLElement>('.cdf-ref-card');
      expect(
        Array.from(cards).map((c) => c.querySelector('h3')?.textContent),
      ).toEqual(['Code exercise', 'AI prompt', 'Scenario']);
      cards[0].querySelector('button')!.click();
      cards[2].querySelector('button')!.click();
      await settle(fixture);
      expect(host.activated).toEqual([
        { kind: 'exercise', id: '0192f3a4-0000-7000-8000-000000000001' },
        { kind: 'scenario', id: '0192f3a4-0000-7000-8000-000000000003' },
      ]);
    });

    it('mounts the projected cdfLessonRef template instead of the card', async () => {
      const { fixture, host, el } = await mount();
      host.useSlot.set(true);
      await settle(fixture);
      const runners = el.querySelectorAll<HTMLButtonElement>('button.runner');
      expect(runners).toHaveLength(3);
      expect(runners[1].textContent).toContain(
        'Runner aiPrompt 0192f3a4-0000-7000-8000-000000000002',
      );
      runners[1].click();
      expect(host.activated).toEqual([
        { kind: 'aiPrompt', id: '0192f3a4-0000-7000-8000-000000000002' },
      ]);
      expect(el.querySelector('.cdf-ref-card')).toBeNull();
    });
  });

  it('lets apps override blocks through LESSON_BLOCK_RENDERER', async () => {
    @Component({
      selector: 'cdf-test-divider',
      template: '<div class="custom-divider">custom</div>',
    })
    class CustomDivider {
      readonly node = input<unknown>();
    }
    const { el } = await mount([
      {
        provide: LESSON_BLOCK_RENDERER,
        useValue: {
          resolve: (t: string): Type<unknown> | null =>
            t === 'horizontalRule' ? CustomDivider : null,
        },
      },
    ]);
    expect(el.querySelector('.custom-divider')).toBeTruthy();
    expect(el.querySelector('hr')).toBeNull();
  });
});
