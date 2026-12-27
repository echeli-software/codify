#!/usr/bin/env node
/**
 * Sound probe: node tools/scripts/probes/sound-browser.mjs
 *
 * Requires API (:3000), student (:4201) and the dev DB. Uses a brand-new dev learner and its own course; removes both.
 * Records every sample WebAudio starts (file, pitch, delay, context state) and checks, at 390 and 1280 px:
 *   - a wrong answer, then five right ones: `correct` climbs the scale, `combo` follows from the third.
 *   - Finish: `tap`, then the lesson phrase, then `levelUp` when its overlay opens.
 *   - The first adoption: `success`, then the new pet's voice. Tapping the pet on Today speaks again.
 *   - Muted: nothing plays. No console / page errors, no failed sound request.
 */
import { execSync } from 'node:child_process';
import puppeteer from '../../../node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js';

const STU = 'http://localhost:4201';
const API = 'http://localhost:3000/api';
let failures = 0;
const must = (c, l, ctx = '') => {
  if (c) console.log('  OK:', l);
  else {
    failures += 1;
    console.error('  FAIL:', l, '—', ctx);
  }
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sql = (q) =>
  execSync(
    `docker exec codify-postgres psql -U codify -d codify_dev -A -t -c "${q.replace(/"/g, '\\"')}"`,
    { encoding: 'utf8' },
  ).trim();
async function api(method, path, body, who = 'admin') {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer dev-token-${who}`,
      'idempotency-key': crypto.randomUUID(),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (res.status >= 400)
    throw new Error(`${method} ${path}: ${res.status} ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : null;
}

/** Tag each decoded buffer with its URL and log what is started. */
function recorder() {
  window.__cues = [];
  const urls = new WeakMap();
  const names = new WeakMap();
  const body = Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer = async function () {
    const b = await body.call(this);
    urls.set(b, this.url);
    return b;
  };
  const decode = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = async function (b) {
    const url = urls.get(b);
    const out = await decode.call(this, b);
    names.set(out, url?.split('/').pop().replace('.mp3', ''));
    return out;
  };
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (at = 0) {
    window.__cues.push({
      file: names.get(this.buffer),
      semis: Math.round(12 * Math.log2(this.playbackRate.value)),
      delay: Math.round(Math.max(0, at - this.context.currentTime) * 100) / 100,
      state: this.context.state,
      t: Math.round(performance.now()),
      overlay: !!document.querySelector(
        'cdf-level-up-overlay, [data-testid="level-up-overlay"]',
      ),
    });
    return start.call(this, at);
  };
  const osc = OscillatorNode.prototype.start;
  OscillatorNode.prototype.start = function (at) {
    window.__cues.push({ file: 'SYNTH' });
    return osc.call(this, at);
  };
}

async function run(width, lessonId) {
  console.log(`\n${width} px`);
  const who = `student${7000 + (Date.now() % 90_000)}`,
    clerk = `dev-${who}`;
  const uid = (await api('GET', '/me', null, who)).id;
  sql(`UPDATE "User" SET "birthDate"='1995-05-05' WHERE id='${uid}'`);
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox'],
  });
  const errors = [];
  try {
    const page = await browser.newPage();
    await page.setViewport({ width, height: 900 });
    await page.evaluateOnNewDocument(recorder);
    page.on('pageerror', (e) =>
      errors.push(`pageerror: ${String(e).slice(0, 200)}`),
    );
    page.on('console', (m) => {
      if (m.type() === 'error')
        errors.push(`console: ${m.text().slice(0, 200)}`);
    });
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`);
    });
    await page.goto(`${STU}/login`, { waitUntil: 'domcontentloaded' });
    await page.evaluate((w) => {
      localStorage.setItem(
        'codify.auth.user',
        JSON.stringify({
          id: w,
          email: `${w}@codify.local`,
          displayName: w,
          role: 'STUDENT',
          locale: 'en',
        }),
      );
      localStorage.setItem(
        'codify.auth.token',
        JSON.stringify({
          token: `dev-token-${w.replace('dev-', '')}`,
          expiresAt: null,
        }),
      );
    }, clerk);
    const cues = () => page.evaluate(() => window.__cues.splice(0));
    const click = async (sel) => {
      const h = await page.waitForSelector(sel, { timeout: 12_000 });
      await h.evaluate((e) => e.scrollIntoView({ block: 'center' }));
      await sleep(150);
      await h.click();
    };

    // Skip onboarding first: it would cover Today later.
    await page.goto(`${STU}/today`, { waitUntil: 'networkidle2' });
    await page.evaluate(() =>
      [...document.querySelectorAll('button')]
        .find((b) => b.textContent?.trim() === 'Necessary only')
        ?.click(),
    );
    await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          '[data-testid="onboarding"] ion-button, [data-testid="onboarding"] button',
        ),
      ]
        .find((b) => /^Skip$/i.test(b.textContent?.trim() ?? ''))
        ?.click(),
    );
    await sleep(800);

    await page.goto(`${STU}/lessons/${lessonId}`, {
      waitUntil: 'networkidle2',
    });
    await page.waitForSelector('#quiz-q1');
    await cues();
    for (let i = 1; i <= 6; i += 1) {
      await click(`#quiz-q${i} input[value="${i === 1 ? 'b' : 'a'}"]`);
      await click(`#quiz-q${i} .cdf-quiz__check`);
      await sleep(500);
    }
    const quiz = await cues();
    const show = (l) =>
      l
        .map(
          (c) =>
            `${c.file}${c.semis ? `+${c.semis}` : ''}${c.delay ? `@${c.delay}` : ''}`,
        )
        .join(' ');
    console.log('  quiz:', show(quiz));
    must(
      /^wrong(-\d)?$/.test(quiz[0]?.file ?? ''),
      'the wrong answer plays `wrong`',
      show(quiz),
    );
    must(
      quiz
        .filter((c) => c.file === 'correct')
        .map((c) => c.semis)
        .join() === '0,2,4,7,9',
      '`correct` climbs the scale',
      show(quiz),
    );
    must(
      quiz
        .filter((c) => c.file === 'combo')
        .map((c) => c.semis)
        .join() === '4,7,9' &&
        quiz.filter((c) => c.file === 'combo').every((c) => c.delay > 0.1),
      '`combo` follows from the third, at the same height',
      show(quiz),
    );
    must(
      quiz.every((c) => c.state === 'running'),
      'the audio context is running',
    );

    await click('[data-testid="quiz-submit"] ion-button');
    await sleep(3500);
    const done = await cues();
    console.log('  finish:', show(done));
    must(
      /^tap/.test(done[0]?.file ?? '') &&
        /^(reward|quest)/.test(done[1]?.file ?? '') &&
        done.some((c) => c.file === 'levelUp'),
      'Finish: tap, phrase, then level-up',
      show(done),
    );
    const up = done.find((c) => c.file === 'levelUp');
    must(
      !!up && up.t - done[1].t > 400,
      'the fanfare waits for the overlay',
      String(up && up.t - done[1].t),
    );
    await page.screenshot({
      path: `${process.env.SHOTS ?? '/tmp'}/sound-${width}-levelup.png`,
    });

    await page.goto(`${STU}/today`, { waitUntil: 'networkidle2' });
    await click(
      '[data-testid="starter-nest"] [data-testid="nest-adopt"] ion-button',
    );
    await sleep(700);
    await click('[data-testid="nest-name-skip"]');
    await page.waitForSelector('[data-testid="nest-celebration"]', {
      timeout: 12_000,
    });
    await sleep(900);
    const adopt = await cues();
    console.log('  adopt:', show(adopt));
    const hello = adopt.findIndex((c) => /^pet-/.test(c.file ?? ''));
    must(
      adopt.some((c) => c.file === 'success') &&
        hello > 0 &&
        adopt[hello].semis === 4,
      'the new pet says hello, in a baby voice',
      show(adopt),
    );
    await click('[data-testid="nest-done"] ion-button');
    await sleep(800);
    await cues();
    await click('a.hero__portrait cdf-pet-portrait');
    await sleep(600);
    const tap = await cues();
    console.log('  tap the pet:', show(tap));
    must(
      tap.length === 1 &&
        tap[0].file?.replace(/-\d$/, '') ===
          adopt[hello]?.file.replace(/-\d$/, ''),
      'tapping the pet on Today plays the same species',
      show(tap),
    );

    // Pets: open a nest, then name the pet, then pick a colour.
    sql(`UPDATE "PetWallet" SET invites=1 WHERE "userId"='${uid}'`);
    await page.goto(`${STU}/pets`, { waitUntil: 'networkidle2' });
    await click('[data-testid="pets-rename"]');
    await page.type('[data-testid="pets-name-input"]', 'Bolota');
    await click('[data-testid="pets-name-save"] ion-button');
    await sleep(900);
    const named = await cues();
    console.log('  name the pet:', show(named));
    must(
      named.length === 1 &&
        named[0].file?.replace(/-\d$/, '') ===
          adopt[hello]?.file.replace(/-\d$/, ''),
      'a named pet answers',
      show(named),
    );
    await click('[data-color="c07"]');
    await sleep(900);
    const colour = await cues();
    must(
      colour.map((c) => c.file).join() === 'toggle',
      'a colour pick clicks',
      show(colour),
    );
    await click('[data-tab="nest"]');
    await click('[data-testid="nest-open-btn"] ion-button');
    await sleep(1200);
    const nest = await cues();
    must(
      nest.map((c) => c.file).join() === 'chest',
      'a nest opens with `chest`',
      show(nest),
    );

    // Review: the lesson above, due now, one answer wrong at most.
    sql(
      `UPDATE "ReviewCard" SET "dueAt"=now() - interval '1 hour' WHERE "userId"='${uid}'`,
    );
    await page.goto(`${STU}/skills/review`, { waitUntil: 'networkidle2' });
    for (let i = 1; i <= 6; i += 1)
      await click(`#quiz-q${i} input[value="a"]`);
    await click('[data-testid="review-submit"] ion-button');
    await page.waitForSelector('[data-testid="review-result"]');
    await sleep(500);
    await click('[data-testid="review-next"] ion-button');
    await sleep(900);
    const review = await cues();
    console.log('  review:', show(review));
    must(
      review.map((c) => c.file).join() === 'correct,success',
      'a review answers, then closes with a phrase',
      show(review),
    );

    await page.evaluate(() => localStorage.setItem('codify.sound', 'off'));
    await page.goto(`${STU}/today`, { waitUntil: 'networkidle2' });
    await click('a.hero__portrait cdf-pet-portrait');
    await sleep(600);
    must((await cues()).length === 0, 'muted: silence');
    must(
      ![...quiz, ...done, ...adopt, ...tap, ...named, ...nest, ...review].some((c) => c.file === 'SYNTH'),
      'samples everywhere, no synth fallback',
    );
    must(
      errors.length === 0,
      'no console, page or request errors',
      errors.slice(0, 5).join(' | '),
    );
  } catch (e) {
    const page = (await browser.pages()).at(-1);
    await page
      ?.screenshot({
        path: `${process.env.SHOTS ?? '/tmp'}/sound-${width}-failed.png`,
      })
      .catch(() => undefined);
    console.error(
      '  page errors:',
      errors.slice(0, 5).join(' | ') || 'none',
      '| url:',
      page?.url(),
    );
    throw e;
  } finally {
    await browser.close();
    sql(`DELETE FROM "User" WHERE id='${uid}'`);
  }
}

const tag = Date.now().toString(36);
const cat = await api('POST', '/categories', {
  slug: `snd-${tag}`,
  name: 'Sound probe',
});
const course = await api('POST', '/courses', {
  slug: `snd-c-${tag}`,
  title: 'Sound probe',
  categoryIds: [cat.id],
});
try {
  const mod = await api('POST', `/courses/${course.id}/modules`, {
    title: 'M',
  });
  const lesson = await api('POST', `/modules/${mod.id}/lessons`, {
    title: 'Quiz',
    type: 'QUIZ',
    isFree: true,
    baseXp: 400,
    baseCoins: 10,
  });
  const quizzes = [1, 2, 3, 4, 5, 6].map((n) => ({
    type: 'quiz',
    attrs: {
      id: `q${n}`,
      question: `Question ${n}`,
      kind: 'single',
      options: [
        { id: 'a', text: 'Right' },
        { id: 'b', text: 'Wrong' },
      ],
      correctOptionIds: ['a'],
      explanation: null,
    },
  }));
  await api('PATCH', `/lessons/${lesson.id}`, {
    contentJson: { type: 'doc', version: 1, content: quizzes },
  });
  await api('POST', `/courses/${course.id}/publish`, {});
  for (const width of [390, 1280]) await run(width, lesson.id);
} catch (e) {
  failures += 1;
  console.error('  FAIL:', e);
} finally {
  await api('DELETE', `/courses/${course.id}`).catch(() =>
    api('POST', `/courses/${course.id}/archive`, {}),
  );
  await api('DELETE', `/categories/${cat.id}`).catch(() => undefined);
}
console.log(failures ? `\n${failures} failure(s)` : '\nSound probe passed');
process.exit(failures ? 1 : 0);
