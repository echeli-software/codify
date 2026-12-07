#!/usr/bin/env node
/**
 * Pets-identity browser probe. Sections are cumulative per phase:
 *   node tools/scripts/probes/pets-identity-browser.mjs [--phase=N]
 *   (no flag: phases 1 to 4; --phase=N runs only that section)
 *
 * Requires API (:3000), student (:4201) and the seeded dev DB (seed-shop.mjs).
 *
 * Phase 1 ("sink first"), at 430px:
 *   - Reset dev-student, 20,000 coins, premium on.
 *   - Shop has no countdown; a limited card shows a plain date.
 *   - Buy a habitat, a frame and a trick through the shop sheet; on /pets
 *     equip all three in Look; after a reload all three are still selected.
 *   - sql: the seed has 10 premium-only cosmetics, none seasonal.
 *   - No console / page errors.
 *
 * Phase 2 ("identity everywhere"), at 430px; the API throttles 60 requests a
 * minute per user, so the sections pace themselves:
 *   - Two dev students with the same common pet and different colours: their
 *     32 px league badges differ in disc colour, both names visible; league,
 *     friends rows never show the nickname (the public profile shows the
 *     moderated one); no human avatar.
 *   - A lesson completion hops the Today portrait; OS reduced motion: no hop.
 *   - Offline reload still draws the shell and Today portrait; a user without
 *     a pet gets initials on Today, shell, league and profile.
 *   - No request to a provider photo host, online or offline.
 *   - Report a league row twice (row overflow menu → Report): one OPEN row; admin resolves clear_nickname
 *     (AuditLog user.report_resolved).
 *   - identity.publicBaseMaterial flips the league art of a legendary pet but
 *     not GET /pets.
 *   - Offline equip queues, then replays; /avatar redirects to Today; a blocked
 *     nickname gets the inline error. No console / page errors.
 *
 * Phase 3 ("mentor"), at 430px, dev-student:
 *   - sql: the active pet is adult; two baby pets with different XP (A high, B low).
 *   - /pets: "Growing with <active>" on A only; "Mentor this one" on A and B, never on
 *     the active pet. No countdown / guilt wording on the page.
 *   - A lesson raises A's XP, not B's. Tap "Mentor this one" on B: PUT /pets/mentored
 *     stored, the line moves to B. The next lesson raises B's XP, not A's.
 *   - Tap B again ("Let it pick for me"): back to automatic, the line returns to A.
 *   - Offline: the mentor button is disabled. No console / page errors.
 *
 * Phase 4 ("removal", the first-run check), at 430px, as a brand-new dev user
 * (dev-token-student<N>, created on first request; removed again at the end):
 *   - sign in -> onboarding (the Today flow) -> first lesson -> the starter
 *     nest opens -> adopt and name the pet -> Today shows the scene portrait
 *     -> shop (buy a habitat) -> league (own badge row) -> public profile.
 *   - /avatar lands on Today (the catch-all) and the router config has no
 *     `avatar` route.
 *   - sql sets the streak to 99; one lesson grants `streak-100-ember-habitat`.
 *   - The LGPD export has `identityColor` and no avatar keys.
 *   - No console / page errors.
 */

import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import puppeteer from '../../../node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js';

const STU = 'http://localhost:4201';
const argPhase = Number(process.argv.find((a) => a.startsWith('--phase='))?.slice(8)) || 0;

let failures = 0;
const fail = (m) => { failures += 1; console.error('  FAIL:', m); };
const ok = (m) => console.log('  OK:', m);
const must = (c, l, ctx = '') => (c ? ok(l) : fail(`${l} — ${ctx}`));
function sql(q) {
  return execSync(`docker exec codify-postgres psql -U codify -d codify_dev -A -t -c "${q.replace(/"/g, '\\"')}"`, { encoding: 'utf8' }).trim();
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// The 48 seeded pet cosmetics, by slug from the catalog file (not by prefix: legacy and probe items share prefixes).
const CATALOG = JSON.parse(readFileSync(new URL('../shop-catalog.json', import.meta.url), 'utf8'));
const SEED = `("isActive" AND slug IN (${CATALOG.map((i) => `'${i.slug}'`).join(',')}))`;
// "Available until 31 Dec." (or "Dec 31"), optionally "Returns next year."; never a time left.
const DATE_NOTE = /^(Available until|Disponível até) (\d{1,2} [A-Za-zç]{3,5}|[A-Za-zç]{3,5} \d{1,2})\.( (Returns next year|Volta no ano que vem)\.)?$/;
const BUY = [
  { slot: 'BACKGROUND', chip: 'Background', slug: 'habitat-jungle', name: 'Jungle', id: null },
  { slot: 'FRAME', chip: 'Frame', slug: 'frame-leaves', name: 'Leaves', id: null },
  { slot: 'EMOTE', chip: 'Emote', slug: 'trick-spin', name: 'Spin', id: null },
];

async function phase1() {
  console.log('Phase 1 — sink first (430px)\n');
  const uid = `(SELECT id FROM "User" WHERE "clerkId"='dev-student')`;
  for (const t of ['EquippedItem', 'UserItem', 'CoinTransaction', 'XpEvent']) sql(`DELETE FROM "${t}" WHERE "userId" IN ${uid}`);
  sql(`UPDATE "User" SET coins=20000, "totalXp"=0 WHERE "clerkId"='dev-student'`);
  const sub = `UPDATE "Subscription" SET status='ACTIVE', "currentPeriodEnd"=now()+interval '30 days', "currentPeriodStart"=now() WHERE "userId" IN ${uid}`;
  const subRows = sql(`WITH u AS (${sub} RETURNING 1) SELECT count(*) FROM u`);
  must(Number(subRows) >= 1, 'reset dev-student (20,000 coins, premium on)', `Subscription rows updated: ${subRows}; dev-student needs one to be premium`);
  for (const b of BUY) b.id = sql(`SELECT id FROM "Item" WHERE slug='${b.slug}' AND "isActive"`);

  // Seed facts.
  must(sql(`SELECT count(*) FROM "Item" WHERE ${SEED}`) === '48', 'seed has 48 active pet cosmetics', sql(`SELECT count(*) FROM "Item" WHERE ${SEED}`));
  must(sql(`SELECT sum("costCoins") FROM "Item" WHERE ${SEED}`) === '28650', 'seed total price is 28,650', sql(`SELECT sum("costCoins") FROM "Item" WHERE ${SEED}`));
  const bySlot = sql(`SELECT slot||'='||count(*) FROM "Item" WHERE ${SEED} GROUP BY slot ORDER BY slot`).split('\n').sort().join(' ');
  must(bySlot === 'BACKGROUND=18 EMOTE=6 FRAME=12 PET_ACCESSORY=12', 'seed counts: 18 habitats, 12 frames, 12 accessories, 6 tricks', bySlot);
  must(sql(`SELECT count(*) FROM "Item" WHERE ${SEED} AND "isPremiumOnly"`) === '10', '10 premium-only cosmetics');
  const premiumSlugs = sql(`SELECT slug FROM "Item" WHERE ${SEED} AND "isPremiumOnly" ORDER BY slug`).split('\n').join(' ');
  const wantPremium = ['habitat-castle', 'habitat-night-city', 'habitat-stage', 'habitat-space', 'frame-circuit', 'frame-laurel', 'pet-acc-festa', 'pet-acc-cogumelo', 'trick-dance', 'trick-sparkle'].sort().join(' ');
  must(premiumSlugs === wantPremium, 'the premium-only set is exactly the ten agreed keys', premiumSlugs);
  must(sql(`SELECT count(*) FROM "Item" WHERE ${SEED} AND "isPremiumOnly" AND "seasonEventKey" IS NOT NULL`) === '0', 'none of the premium ones is seasonal');

  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
  const errors = [];
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 430, height: 900 });
    page.on('pageerror', (e) => errors.push(`pageerror: ${String(e).slice(0, 200)}`));
    page.on('console', (m) => {
      if (m.type() === 'error' && !/status of 404/.test(m.text())) errors.push(`console: ${m.text().slice(0, 200)}`);
    });
    // league/last-week answered 404 with no previous week in older builds (now 204); still tolerated.
    page.on('response', (r) => {
      if (r.status() >= 400 && !/\/league\/last-week/.test(r.url())) errors.push(`http ${r.status()}: ${r.url()}`);
    });
    await page.goto(`${STU}/login`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      localStorage.setItem('codify.auth.user', JSON.stringify({ id: 'dev-student', email: 'student@codify.local', displayName: 'student', role: 'STUDENT', locale: 'en' }));
      localStorage.setItem('codify.auth.token', JSON.stringify({ token: 'dev-token-student', expiresAt: null }));
    });

    // Shop: no countdown anywhere; a limited card shows a date.
    await page.goto(`${STU}/shop`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('[data-testid="shop-grid"]', { timeout: 15_000 }).catch(() => {});
    must(!!(await page.$('[data-testid="shop-grid"]')), 'shop grid renders');
    // The consent banner must be dismissed (it covers the sheet footer); fail if it is up but has no "Necessary only" target.
    const consent = await page.evaluate(() => {
      const banner = /Cookies and analytics/.test(document.body.innerText);
      const btn = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Necessary only');
      btn?.click();
      return { banner, clicked: !!btn };
    });
    must(!consent.banner || consent.clicked, 'consent banner dismissed (or absent)', JSON.stringify(consent));
    const limited = await page.waitForSelector('[data-testid="limited-section"] .cdf-shop__note', { timeout: 10_000 }).then(() => true).catch(() => false);
    must(limited, 'limited section is pinned and rendered');
    await page.waitForFunction(() => document.querySelectorAll('[data-testid="shop-grid"] .cdf-shop__tile').length > 0, { timeout: 10_000 }).catch(() => {});
    await sleep(800);
    must(!(await page.$('[data-testid="limited-countdown"]')), 'no limited-countdown element');
    const shopText = await page.evaluate(() => document.body.innerText);
    must(!/ends in|\b\d+d \d+h\b|\d+:\d{2}:\d{2}|\bin \d+/i.test(shopText), 'no countdown text on the shop');
    const note = await page.$eval('[data-testid="limited-section"] .cdf-shop__note', (el) => el.textContent?.trim() ?? '').catch(() => '');
    must(DATE_NOTE.test(note) && !/\bin \d+/i.test(note), 'limited card shows a plain date', JSON.stringify(note));

    // Buy a habitat, a frame and a trick through the sheet.
    for (const b of BUY) {
      // Switch the slot chip in place: the API allows 60 requests a minute per user.
      await page.evaluate((chip) => [...document.querySelectorAll('[data-testid="slot-filters"] button')].find((c) => c.textContent?.trim() === chip)?.click(), b.chip);
      await page.waitForFunction(() => document.querySelector('.cdf-shop__tile'), { timeout: 12_000 }).catch(() => {});
      await sleep(500);
      // The grid is virtual: scroll its viewport until the tile is rendered.
      let clicked = false;
      for (let i = 0; i < 40 && !clicked; i += 1) {
        clicked = await page.evaluate((name) => {
          const tile = [...document.querySelectorAll('[data-testid="shop-grid"] .cdf-shop__tile')].find((t) => t.querySelector('.cdf-shop__name')?.textContent?.trim() === name);
          const btn = tile?.querySelector('button.cdf-shop__art');
          btn?.click();
          return !!btn;
        }, b.name);
        if (!clicked) {
          await page.evaluate(() => { const v = document.querySelector('[data-testid="shop-grid"] .cdf-shop__viewport'); if (v) v.scrollTop += 180; });
          await sleep(120);
        }
      }
      must(clicked, `found ${b.name} tile`);
      if (!clicked) continue;
      await page.waitForSelector('[data-testid="item-sheet"]', { timeout: 8_000 }).catch(() => {});
      await page.evaluate(() => document.querySelector('[data-testid="buy-btn"] ion-button')?.click());
      const owned = await page.waitForFunction((id) => !!document.querySelector(`[data-testid="item-sheet"][data-item-id="${id}"]`) && !!document.querySelector('[data-testid="equip-owned"]'), { timeout: 12_000 }, b.id).then(() => true).catch(() => false);
      const have = sql(`SELECT count(*) FROM "UserItem" WHERE "itemId"='${b.id}' AND "userId" IN ${uid}`);
      must(have === '1', `bought ${b.name} (UserItem row)`, `ui=${owned}`);
    }

    await sleep(20_000); // let the per-minute request budget refill
    // Pets: equip all three in Look; reload; still selected + preview shows them.
    await page.goto(`${STU}/pets`, { waitUntil: 'networkidle2' });
    await page.waitForSelector('[data-testid="look-panel"]', { timeout: 15_000 }).catch(() => {});
    must(!!(await page.$('[data-testid="look-panel"]')), 'Look panel renders on /pets');
    for (const b of BUY) {
      await page.evaluate((slot, id) => document.querySelector(`[data-testid="look-panel"] [data-slot="${slot}"] [data-option="${id}"]`)?.click(), b.slot, b.id);
      await sleep(400);
    }
    const selected = () => page.evaluate((ids) => ids.map(([s, id]) => document.querySelector(`[data-testid="look-panel"] [data-slot="${s}"] [data-option="${id}"]`)?.getAttribute('aria-pressed') === 'true'), BUY.map((b) => [b.slot, b.id]));
    must((await selected()).every(Boolean), 'all three picked in Look', JSON.stringify(await selected()));
    await sleep(800);
    await page.reload({ waitUntil: 'networkidle2' });
    await page.waitForSelector('[data-testid="look-panel"] [data-option]', { timeout: 15_000 }).catch(() => {});
    await sleep(500);
    must((await selected()).every(Boolean), 'all three still selected after reload', JSON.stringify(await selected()));
    const eq = sql(`SELECT count(*) FROM "EquippedItem" WHERE "userId" IN ${uid} AND "itemId" IN (${BUY.map((b) => `'${b.id}'`).join(',')})`);
    must(eq === '3', 'three EquippedItem rows persisted', eq);
    const preview = await page.evaluate(() => {
      const p = document.querySelector('[data-testid="look-panel"] cdf-pet-portrait');
      return { bg: !!p?.querySelector('.cdf-pet-portrait__bg'), frame: !!p?.querySelector('.cdf-pet-portrait__frame') };
    });
    must(preview.bg && preview.frame, 'preview shows habitat and frame', JSON.stringify(preview));
    if (process.env.PROBE_SHOT) await page.screenshot({ path: process.env.PROBE_SHOT, fullPage: true });
  } finally {
    await browser.close();
  }
  must(errors.length === 0, 'no console or page errors', errors.slice(0, 5).join(' | '));
}

// ─── Phase 2 ────────────────────────────────────────────────────────────────
const API = 'http://localhost:3000/api';
const ADM = 'http://localhost:4202';
const PHOTO_HOST = /img\.clerk|clerk\.test|googleusercontent|gravatar|images\.clerk/i;
const STUB_PHOTO = 'https://img.clerk.test/p.png';
const NICK = 'Zorro';
const HUMAN = 'cdf-avatar-renderer, cdf-app-avatar, ion-avatar, cdf-avatar-with-frame, cdf-avatar-builder, cdf-avatar-option-grid, cdf-avatar';

async function api(method, path, body, who = 'admin') {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'content-type': 'application/json', authorization: `Bearer dev-token-${who}`, 'idempotency-key': crypto.randomUUID() },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, text, body: text ? JSON.parse(text) : null };
}
const uidOf = (clerk) => sql(`SELECT id FROM "User" WHERE "clerkId"='${clerk}'`);

// The API throttles 60 requests a minute per user: every navigation waits until the last minute is quiet enough.
const apiLog = {};
const noteApi = (who) => (apiLog[who] ??= []).push(Date.now());
async function budget(who, max = 30) {
  const recent = () => (apiLog[who] ??= []).filter((t) => Date.now() - t < 60_000).length;
  while (recent() > max) await sleep(1_000);
}

/** A 430px student/admin page with error + request logging; `state` toggles API blocking. */
async function openPage(browser, { who, role = 'STUDENT', app = STU, reqs, errors, state, reduced = false }) {
  // Own browser context per user page: pages in the default context share localStorage, so a second user would sign the first one out.
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  page.ctx = ctx;
  await page.setViewport({ width: 430, height: 900 });
  if (reduced) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.setRequestInterception(true);
  page.who = who;
  page.on('request', (req) => {
    const url = req.url();
    reqs.push(url);
    if (url.includes(':3000/api') && !state.blockApi) noteApi(who);
    if (PHOTO_HOST.test(url) || (state.blockApi && url.includes(':3000/api'))) req.abort().catch(() => {});
    else req.continue().catch(() => {});
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e).slice(0, 200)}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !state.quiet && !/status of 404|ERR_FAILED|ERR_INTERNET/.test(m.text())) errors.push(`console: ${m.text().slice(0, 200)}`);
  });
  page.on('response', (r) => {
    if (r.status() >= 400 && !state.quiet && !/\/league\/last-week/.test(r.url())) errors.push(`http ${r.status()}: ${r.url()}`);
  });
  await page.goto(`${app}/login`, { waitUntil: 'domcontentloaded' });
  await page.evaluate((w, r, photo) => {
    localStorage.setItem('codify.auth.user', JSON.stringify({ id: w, email: `${w}@codify.local`, displayName: w, role: r, avatarUrl: photo, imageUrl: photo, locale: 'en' }));
    localStorage.setItem('codify.auth.token', JSON.stringify({ token: `dev-token-${w.replace('dev-', '')}`, expiresAt: null }));
  }, who, role, STUB_PHOTO);
  return page;
}
const visit = async (page, path, sel) => {
  await budget(page.who);
  await page.goto(`${STU}${path}`, { waitUntil: 'networkidle2' });
  if (sel) await page.waitForSelector(sel, { timeout: 15_000 }).catch(() => fail(`${path}: selector never appeared: ${sel}`));
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Necessary only')?.click());
  await sleep(600);
};
const noHuman = (page, root = 'body') => page.evaluate((sel, r) => (document.querySelector(r)?.querySelectorAll(sel).length ?? 1) === 0, HUMAN, root);
/** Disc colour and size of a badge portrait in a league row. */
const rowBadge = (page, id) => page.evaluate((uid) => {
  const el = document.querySelector(`.lg__portrait[data-user-id="${uid}"] cdf-pet-portrait`);
  if (!el) return null;
  return { bg: getComputedStyle(el.querySelector('.cdf-pet-portrait__disc')).backgroundColor, w: Math.round(el.getBoundingClientRect().width), pet: !!el.querySelector('.cdf-pet-portrait__pet'), initials: el.querySelector('.cdf-pet-portrait__initials')?.textContent?.trim() ?? null };
}, id);
/** Text lines of the league row that owns this user's portrait (the largest ancestor holding only that portrait). */
const rowLines = (page, id) => page.evaluate((uid) => {
  let el = document.querySelector(`.lg__portrait[data-user-id="${uid}"]`);
  if (!el) return [];
  while (el.parentElement && el.parentElement.querySelectorAll('.lg__portrait').length === 1) el = el.parentElement;
  return el.innerText.split('\n').map((l) => l.trim()).filter(Boolean);
}, id);
/** True when any element attribute a screen reader or tooltip would expose carries the text. */
const attrHas = (page, text) => page.evaluate((t) => [...document.querySelectorAll('[aria-label],[title],[alt]')].some((e) => ['aria-label', 'title', 'alt'].some((a) => (e.getAttribute(a) ?? '').includes(t))), text);
/** Pick a reason in the Ionic action sheet (its buttons live in a shadow root). */
const pickSheet = (page, label) => page.waitForFunction((l) => {
  // Every open sheet: the overflow menu may still be leaving when the reasons sheet opens.
  const btns = [...document.querySelectorAll('ion-action-sheet')].flatMap((sheet) => [...(sheet.shadowRoot?.querySelectorAll('button') ?? []), ...sheet.querySelectorAll('button')]);
  const b = btns.find((x) => x.textContent?.trim() === l);
  if (b) { b.click(); return true; }
  return false;
}, { timeout: 8_000 }, label).then(() => true).catch(() => false);
const idbQueue = (page) => page.evaluate(() => new Promise((res) => {
  const r = indexedDB.open('codify-offline');
  r.onsuccess = () => {
    const all = r.result.transaction('queue').objectStore('queue').getAll();
    all.onsuccess = () => { res(all.result.map((e) => e.kind)); r.result.close(); };
    all.onerror = () => res(null);
  };
  r.onerror = () => res(null);
}));
const watchReactions = (page) => page.evaluate(() => {
  window.__react = false;
  new MutationObserver(() => {
    if (!window.__react && document.querySelector('a.hero__portrait .cdf-pet--hop, a.hero__portrait [class*="cdf-pet--trick-"]')) {
      window.__react = true;
      window.__reactAt = performance.now();
    }
  }).observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });
});
const goToday = (page) => page.evaluate(() => (document.querySelector('a[href="/today"]') ?? document.querySelector('a[href$="/today"]'))?.click());

async function completeLesson(page, lessonId) {
  await visit(page, `/lessons/${lessonId}`, '[data-testid="lesson-complete-btn"]');
  await watchReactions(page);
  await page.evaluate(() => document.querySelector('[data-testid="lesson-complete-btn"] ion-button')?.click());
  const done = await page.waitForSelector('[data-testid="lesson-completed"]', { timeout: 12_000 }).then(() => true).catch(() => false);
  await page.evaluate(() => { window.__doneAt = performance.now(); });
  await goToday(page);
  const today = await page.waitForSelector('a.hero__portrait cdf-pet-portrait .cdf-pet', { timeout: 10_000 }).then(() => true).catch(() => false);
  return { done, today: today && new URL(page.url()).pathname === '/today' };
}

async function phase2() {
  console.log('\nPhase 2 — identity everywhere (430px)\n');
  if (!argPhase) await sleep(61_000); // phase 1 just used dev-student's request budget
  const tag = Date.now().toString(36);
  const S1 = uidOf('dev-student'), S2 = uidOf('dev-student1'), S0 = uidOf('dev-student100');
  const name1 = sql(`SELECT "displayName" FROM "User" WHERE id='${S1}'`);

  // Seed: same common pet, different colours; S2 has a nickname; S0 has no pet; S1 and S2 are friends.
  for (const [id, color] of [[S1, 'c01'], [S2, 'c07']]) {
    sql(`INSERT INTO "PetInstance" ("userId","entryKey",source) VALUES ('${id}','sapo.base','ADMIN_GRANT') ON CONFLICT ("userId","entryKey") DO NOTHING`);
    sql(`UPDATE "User" SET "activePetId"=(SELECT id FROM "PetInstance" WHERE "userId"='${id}' AND "entryKey"='sapo.base'), "identityColor"='${color}' WHERE id='${id}'`);
  }
  sql(`UPDATE "PetInstance" SET nickname='${NICK}' WHERE "userId"='${S2}' AND "entryKey"='sapo.base'`);
  sql(`UPDATE "PetInstance" SET nickname=NULL WHERE "userId"='${S1}' AND "entryKey"='sapo.base'`);
  sql(`UPDATE "User" SET "activePetId"=NULL WHERE id='${S0}'`);
  sql(`INSERT INTO "Friendship" ("userAId","userBId") SELECT LEAST('${S1}','${S2}'), GREATEST('${S1}','${S2}') WHERE NOT EXISTS (SELECT 1 FROM "Friendship" WHERE "userAId" IN ('${S1}','${S2}') AND "userBId" IN ('${S1}','${S2}'))`);
  sql(`DELETE FROM "UserReport" WHERE "reporterId"='${S1}' AND "targetId"='${S2}'`);
  sql(`UPDATE "User" SET "totalXp"=0 WHERE id='${S1}'`);
  const frameId = sql(`SELECT id FROM "Item" WHERE slug='frame-leaves' AND "isActive"`);
  sql(`INSERT INTO "UserItem" ("userId","itemId",source) SELECT '${S1}','${frameId}','ADMIN_GRANT' WHERE NOT EXISTS (SELECT 1 FROM "UserItem" WHERE "userId"='${S1}' AND "itemId"='${frameId}')`);
  sql(`DELETE FROM "EquippedItem" WHERE "userId"='${S1}' AND "itemId"='${frameId}'`);
  must((await api('PUT', '/admin/gamification/config', { 'identity.publicBaseMaterial': null })).status === 200, 'flag identity.publicBaseMaterial reset to default');

  // Two free lessons through the API (one per hop check).
  const cat = (await api('POST', '/categories', { slug: `p2-${tag}`, name: 'P2' })).body;
  const course = (await api('POST', '/courses', { slug: `p2-c-${tag}`, title: 'P2', categoryIds: [cat.id] })).body;
  const mod = (await api('POST', `/courses/${course.id}/modules`, { title: 'M' })).body;
  const lessons = [];
  for (const n of [1, 2]) {
    const l = (await api('POST', `/modules/${mod.id}/lessons`, { title: `L${n}`, type: 'READING', isFree: true, baseXp: 10, baseCoins: 4 })).body;
    await api('PATCH', `/lessons/${l.id}`, { contentJson: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: `p2 ${tag} ${n}` }] }] } });
    lessons.push(l);
  }
  await api('POST', `/courses/${course.id}/publish`, {});
  ok('seeded: 2 dev students on sapo.base (c01/c07), nickname on student1, friendship, 2 lessons');

  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
  const errors = [];
  const reqs = [];
  const state = { blockApi: false, quiet: false };
  try {
    // ── Positive control for the photo-host check ──────────────────────────
    // The detector (request log + PHOTO_HOST) must see an <img> to the stub photo, and the
    // stub must be planted in the app's stored auth user (the Clerk path itself is covered
    // by the F27 unit test: dev auth never reads imageUrl from a provider).
    const ctl = await openPage(browser, { who: 'dev-student', reqs, errors, state });
    await ctl.evaluate((u) => { const i = new Image(); i.src = `${u}?control=1`; document.body.appendChild(i); }, STUB_PHOTO);
    await sleep(1_000);
    must(reqs.some((u) => PHOTO_HOST.test(u) && u.includes('control=1')), 'photo-host detector sees a planted <img> (positive control)');
    must(await ctl.evaluate((u) => (localStorage.getItem('codify.auth.user') ?? '').includes(u), STUB_PHOTO), 'the stub provider photo is planted in the stored auth user');
    await ctl.close();

    // ── Student with a pet ─────────────────────────────────────────────────
    const page = await openPage(browser, { who: 'dev-student', reqs, errors, state });
    await visit(page, '/today', 'a.hero__portrait cdf-pet-portrait');
    const today = await page.evaluate(() => ({
      scene: !!document.querySelector('a.hero__portrait cdf-pet-portrait .cdf-pet'),
      shell: !!document.querySelector('[data-testid="shell-user"] cdf-pet-portrait .cdf-pet-portrait__pet'),
    }));
    must(today.scene, 'Today draws the scene pet portrait', JSON.stringify(today));
    must(today.shell, 'the shell header draws the badge portrait', JSON.stringify(today));
    must(await noHuman(page), 'Today: no human avatar');

    await visit(page, '/profile', 'ion-content cdf-pet-portrait');
    must(await page.evaluate(() => !!document.querySelector('ion-content cdf-pet-portrait .cdf-pet')), 'Profile draws the card portrait (in the page body, not the shell)');
    must(await noHuman(page), 'Profile: no human avatar');

    await visit(page, '/league', `.lg__portrait[data-user-id="${S2}"] cdf-pet-portrait`);
    const b1 = await rowBadge(page, S1), b2 = await rowBadge(page, S2);
    must(!!b1 && !!b2, 'league has rows for both dev students', JSON.stringify({ b1, b2 }));
    must(b1?.w === 32 && b2?.w === 32, 'league badges are 32 px', JSON.stringify({ b1, b2 }));
    must(b1?.pet && b2?.pet && b1.bg !== b2.bg, 'same common pet, different colours: the discs differ', JSON.stringify({ b1: b1?.bg, b2: b2?.bg }));
    const leagueText = await page.evaluate(() => document.body.innerText);
    const l1 = await rowLines(page, S1), l2 = await rowLines(page, S2);
    must(l1.some((l) => l === name1 || l === `${name1} (you)`) && l2.includes('Student 1'), 'both names are visible, each inside its own league row', JSON.stringify({ l1, l2 }));
    must(!leagueText.includes(NICK) && !(await attrHas(page, NICK)), 'league: no nickname in text or aria-label/title/alt');
    must(await noHuman(page), 'League: no human avatar');

    // No visible "Report" text link on league rows: it is in the row's overflow menu.
    must(await page.evaluate(() => ![...document.querySelectorAll('cdf-leaderboard-table button, cdf-leaderboard-table a')].some((b) => /^Report\b/.test(b.textContent?.trim() ?? ''))), 'league rows have no visible Report link');
    // Report a league row, twice: one OPEN row.
    const reportRow = async () => {
      const clicked = await page.evaluate(() => {
        const b = [...document.querySelectorAll('[data-testid="member-more"]')].find((x) => /^More options for Student 1$/.test(x.getAttribute('aria-label') ?? ''));
        b?.click();
        return !!b;
      });
      if (!clicked) return false;
      // Overflow menu → "Report" → the reasons sheet. Each sheet gets its enter
      // animation first: Ionic ignores a button tap on a sheet still presenting.
      await sleep(600);
      if (!(await pickSheet(page, 'Report'))) return false;
      await sleep(900);
      if (!(await pickSheet(page, "Their pet's name"))) return false;
      return page.waitForFunction(() => document.body.innerText.includes('Thanks. Our team will take a look.'), { timeout: 8_000 }).then(() => true).catch(() => false);
    };
    must(await reportRow(), 'report action shows the confirmation toast');
    await sleep(4_500); // let the toast go
    must(await reportRow(), 'reporting the same row again also confirms');
    const open = sql(`SELECT count(*) FROM "UserReport" WHERE "reporterId"='${S1}' AND "targetId"='${S2}' AND reason='PET_NICKNAME' AND status='OPEN'`);
    must(open === '1', 'reporting twice leaves one open row', open);
    const reportId = sql(`SELECT id FROM "UserReport" WHERE "reporterId"='${S1}' AND "targetId"='${S2}' AND status='OPEN'`);

    // (No fixed sleep here: visit() waits for the per-user request budget instead.)
    await visit(page, '/friends', `.fr__row[data-user-id="${S2}"]`);
    const fr = await page.evaluate((nick, uid) => ({
      s2Row: !!document.querySelector(`.fr__row[data-user-id="${uid}"]`),
      s2Badge: !!document.querySelector(`.fr__row[data-user-id="${uid}"] cdf-pet-portrait .cdf-pet-portrait__pet`),
      nick: document.body.innerText.includes(nick),
    }), NICK, S2);
    must(fr.s2Row && fr.s2Badge, "Friends: student1's own row draws a pet badge", JSON.stringify(fr));
    must(!fr.nick && !(await attrHas(page, NICK)), 'friends: no nickname in text or aria-label/title/alt');
    must(await noHuman(page), 'Friends: no human avatar');

    await visit(page, `/u/${S2}`, 'ion-content cdf-pet-portrait');
    const pub = await page.evaluate(() => ({
      portrait: !!document.querySelector('ion-content cdf-pet-portrait .cdf-pet'),
      label: document.querySelector('ion-content cdf-pet-portrait[role="img"], ion-content [role="img"][aria-label]')?.getAttribute('aria-label') ?? '',
    }));
    must(pub.portrait, 'public profile draws the card portrait', JSON.stringify(pub));
    must(/^Student 1, with /.test(pub.label), 'public profile labels the portrait with the exact name', pub.label);
    must(await noHuman(page), 'Public profile: no human avatar');

    // /avatar is gone.
    await budget(page.who);
    await page.goto(`${STU}/avatar`, { waitUntil: 'networkidle2' });
    await sleep(500);
    must(new URL(page.url()).pathname === '/today', '/avatar redirects to Today', page.url());

    // Pets: blocked nickname, offline equip queue + replay.
    await visit(page, '/pets', '[data-testid="look-panel"] [data-option]');
    await page.evaluate(() => document.querySelector('[data-testid="pets-rename"]')?.click());
    await page.waitForSelector('[data-testid="pets-name-input"]', { timeout: 8_000 }).catch(() => {});
    await page.type('[data-testid="pets-name-input"]', 'shit');
    await page.keyboard.press('Enter'); // submits the rename form
    const nameErr = await page.waitForSelector('[data-testid="pets-name-error"]', { timeout: 8_000 }).then(() => page.$eval('[data-testid="pets-name-error"]', (e) => e.textContent?.trim())).catch(() => null);
    must(nameErr === 'Pick another name.', 'a blocked nickname gets the inline error', String(nameErr));
    must(sql(`SELECT count(*) FROM "PetInstance" WHERE "userId"='${S1}' AND lower(coalesce(nickname,''))='shit'`) === '0', 'the blocked nickname was not stored');
    await page.keyboard.press('Escape');

    const opt = `[data-testid="look-panel"] [data-slot="FRAME"] [data-option="${frameId}"]`;
    must(!!(await page.$(opt)), 'the owned frame is offered in Look');
    state.quiet = true;
    const queued = (k) => (Array.isArray(k) ? k.filter((x) => x === 'identity_equip').length : -1);
    const base = queued(await idbQueue(page));
    must(base === 0, 'queue baseline: no identity_equip event before the offline pick', String(base));
    await page.setOfflineMode(true);
    await sleep(500);
    await page.evaluate((s) => document.querySelector(s)?.click(), opt);
    await sleep(1_000);
    const q = await idbQueue(page);
    must(queued(q) > base, 'offline equip queues an identity_equip event', JSON.stringify(q));
    must(sql(`SELECT count(*) FROM "EquippedItem" WHERE "userId"='${S1}' AND "itemId"='${frameId}'`) === '0', 'nothing is written while offline');
    await page.setOfflineMode(false);
    let replayed = false;
    for (let i = 0; i < 30 && !replayed; i += 1) {
      await sleep(1_000);
      replayed = sql(`SELECT count(*) FROM "EquippedItem" WHERE "userId"='${S1}' AND "itemId"='${frameId}'`) === '1';
    }
    must(replayed, 'the queued equip replays when back online');
    let q2 = null;
    for (let i = 0; i < 15; i += 1) {
      q2 = await idbQueue(page);
      if (queued(q2) === 0) break;
      await sleep(1_000);
    }
    must(queued(q2) === 0, 'the queue drains', JSON.stringify(q2));
    state.quiet = false;

    // Offline reload: the portraits still draw from the bundle.
    state.blockApi = true; state.quiet = true;
    await visit(page, '/today', 'a.hero__portrait cdf-pet-portrait');
    const off = await page.evaluate(() => ({
      scene: !!document.querySelector('a.hero__portrait cdf-pet-portrait .cdf-pet'),
      shell: !!document.querySelector('[data-testid="shell-user"] cdf-pet-portrait .cdf-pet-portrait__pet'),
    }));
    must(off.scene && off.shell, 'offline reload: the shell and Today still draw the pet portrait', JSON.stringify(off));
    state.blockApi = false; state.quiet = false;

    // ── Lesson completion hops the Today portrait ──────────────────────────
    const c1 = await completeLesson(page, lessons[0].id);
    must(c1.done && c1.today, 'lesson 1 completes and we land on Today with the hero pet', JSON.stringify(c1));
    const hop = await page.waitForFunction(() => window.__react === true, { timeout: 4_000 }).then(() => true).catch(() => false);
    const lag = await page.evaluate(() => (window.__reactAt ?? Infinity) - window.__doneAt);
    must(hop && lag >= 0 && lag <= 4_000, 'the Today hero pet hops within 4 s of completing a lesson', `lag=${Math.round(lag)}ms`);
    await page.close();

    // ── Reduced motion: no hop, no trick ───────────────────────────────────
    const rm = await openPage(browser, { who: 'dev-student', reqs, errors, state, reduced: true });
    const c2 = await completeLesson(rm, lessons[1].id);
    must(c2.done && c2.today, 'lesson 2 completes under reduced motion and we land on Today with the hero pet', JSON.stringify(c2));
    await sleep(4_500);
    must(await rm.evaluate(() => window.__react === false), 'prefers-reduced-motion: no hop or trick class on the Today hero pet');
    must(!!(await rm.$('a.hero__portrait cdf-pet-portrait')), 'reduced motion: Today still shows the portrait');
    await rm.close();

    // ── A student without a pet: initials ──────────────────────────────────
    const np = await openPage(browser, { who: 'dev-student100', reqs, errors, state });
    const initials = async () => np.evaluate(() => ({
      shell: document.querySelector('[data-testid="shell-user"] .cdf-pet-portrait__initials')?.textContent?.trim() ?? null,
      hero: document.querySelector('a.hero__portrait .cdf-pet-portrait__initials')?.textContent?.trim() ?? null,
    }));
    await visit(np, '/today', 'a.hero__portrait cdf-pet-portrait');
    const i1 = await initials();
    must(!!i1.shell && !!i1.hero, 'no pet: initials on Today and the shell', JSON.stringify(i1));
    await visit(np, '/profile', 'ion-content cdf-pet-portrait');
    must(await np.evaluate(() => !!document.querySelector('ion-content cdf-pet-portrait .cdf-pet-portrait__initials')), 'no pet: initials on Profile (page body, not the shell)');
    await visit(np, '/league', `.lg__portrait[data-user-id="${S0}"] cdf-pet-portrait`);
    const b0 = await rowBadge(np, S0);
    must(!!b0?.initials, 'no pet: initials on the league row', JSON.stringify(b0));
    state.blockApi = true; state.quiet = true;
    await visit(np, '/today', 'a.hero__portrait cdf-pet-portrait');
    const i2 = await initials();
    must(!!i2.shell && !!i2.hero, 'no pet, offline reload: initials on Today and the shell', JSON.stringify(i2));
    state.blockApi = false; state.quiet = false;
    await np.close();

    // ── Admin resolves the report: clear_nickname ──────────────────────────
    const adm = await openPage(browser, { who: 'dev-admin', role: 'ADMIN', app: ADM, reqs, errors, state });
    await budget('dev-admin');
    await adm.goto(`${ADM}/user-reports`, { waitUntil: 'networkidle2' });
    const card = `[data-report-id="${reportId}"]`;
    must(!!(await adm.waitForSelector(card, { timeout: 15_000 }).catch(() => null)), 'admin /user-reports lists the report');
    must(await adm.evaluate((c) => !!document.querySelector(`${c} cdf-pet-portrait`), card), 'the admin queue draws the pet portrait');
    // Scoped to the queue: the admin chrome keeps staff's own initials avatar.
    must(await noHuman(adm, '[data-testid="report-list"]'), 'admin queue: no human avatar');
    await adm.evaluate((c) => document.querySelector(`${c} [data-action="clear_nickname"]`)?.click(), card);
    await adm.waitForSelector('.cdf-confirm__footer', { timeout: 8_000 }).catch(() => {});
    await adm.evaluate(() => document.querySelector('.cdf-confirm__footer cdf-button:last-child')?.click());
    let resolved = false;
    for (let i = 0; i < 15 && !resolved; i += 1) {
      await sleep(1_000);
      resolved = sql(`SELECT status FROM "UserReport" WHERE id='${reportId}'`) === 'RESOLVED';
    }
    must(resolved, 'clear_nickname resolves the report', sql(`SELECT status FROM "UserReport" WHERE id='${reportId}'`));
    must(sql(`SELECT nickname IS NULL FROM "PetInstance" WHERE "userId"='${S2}' AND "entryKey"='sapo.base'`) === 't', 'the reported nickname was cleared');
    must(Number(sql(`SELECT count(*) FROM "AuditLog" WHERE action='user.report_resolved' AND diff::text LIKE '%${reportId}%'`)) >= 1, 'AuditLog has user.report_resolved');
    await adm.close();

    // ── identity.publicBaseMaterial flips league art, not GET /pets ────────
    // student1 (S2) owns the legendary pet, so /pets is read as student1.
    sql(`INSERT INTO "PetInstance" ("userId","entryKey",source) VALUES ('${S2}','coruja.legend','ADMIN_GRANT') ON CONFLICT ("userId","entryKey") DO NOTHING`);
    sql(`UPDATE "User" SET "activePetId"=(SELECT id FROM "PetInstance" WHERE "userId"='${S2}' AND "entryKey"='coruja.legend') WHERE id='${S2}'`);
    const material = async () => (await api('GET', '/league/current', undefined, 'student')).body.members.find((m) => m.userId === S2)?.identity?.pet?.art?.material;
    const petsBefore = (await api('GET', '/pets', undefined, 'student1')).text;
    const ownMaterial = JSON.parse(petsBefore).active?.art?.material;
    must(!!ownMaterial && ownMaterial !== 'none', "the owner's GET /pets shows the legendary pet's material (so the equality check below is not trivial)", String(ownMaterial));
    const off1 = await material();
    must(!!off1 && off1 !== 'none', 'flag off: the legendary pet shows its material on the league', String(off1));
    must((await api('PUT', '/admin/gamification/config', { 'identity.publicBaseMaterial': true })).status === 200, 'flag turned on');
    let on = null;
    for (let i = 0; i < 10 && on !== 'none'; i += 1) { on = await material(); if (on !== 'none') await sleep(1_000); }
    must(on === 'none', "flag on: GET /league/current art has material 'none'", String(on));
    must((await api('GET', '/pets', undefined, 'student1')).text === petsBefore, 'flag on: the owner GET /pets does not change');
  } finally {
    // Always leave the dev DB with the flag off and student1 back on sapo.base.
    await api('PUT', '/admin/gamification/config', { 'identity.publicBaseMaterial': null }).catch(() => undefined);
    sql(`UPDATE "User" SET "activePetId"=(SELECT id FROM "PetInstance" WHERE "userId"='${S2}' AND "entryKey"='sapo.base') WHERE id='${S2}'`);
    sql(`DELETE FROM "PetInstance" WHERE "userId"='${S2}' AND "entryKey"='coruja.legend'`);
    await browser.close();
    if (errors.length) console.error('  page errors so far:', errors.slice(0, 8).join(' | '));
  }
  const photoReqs = reqs.filter((u) => PHOTO_HOST.test(u) && !u.includes('control=1'));
  must(photoReqs.length === 0, 'no request to a provider photo host, online or offline', photoReqs.slice(0, 3).join(' '));
  must(errors.length === 0, 'no console or page errors', errors.slice(0, 5).join(' | '));
}

async function phase3() {
  console.log('\nPhase 3 — mentor (430px)\n');
  if (!argPhase) await sleep(61_000); // phase 2 just used dev-student's request budget
  const tag = Date.now().toString(36);
  const S1 = uidOf('dev-student');
  const A = 'capivara.base', B = 'gato.base', ACT = 'sapo.base';
  const xpOf = (key) => Number(sql(`SELECT xp FROM "PetInstance" WHERE "userId"='${S1}' AND "entryKey"='${key}'`));
  const mentored = () => sql(`SELECT coalesce((SELECT "entryKey" FROM "PetInstance" WHERE id="mentoredPetId"),'-') FROM "User" WHERE id='${S1}'`);

  // What the probe changes, captured first so `finally` can put it back.
  const orig = {
    active: sql(`SELECT coalesce("activePetId",'') FROM "User" WHERE id='${S1}'`),
    mentored: sql(`SELECT coalesce("mentoredPetId",'') FROM "User" WHERE id='${S1}'`),
    xp: sql(`SELECT id||'|'||xp FROM "PetInstance" WHERE "userId"='${S1}'`).split('\n').filter(Boolean).map((r) => r.split('|')),
    existing: new Set(sql(`SELECT "entryKey" FROM "PetInstance" WHERE "userId"='${S1}'`).split('\n').filter(Boolean)),
  };
  let courseId = null;

  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
  const errors = [];
  const reqs = [];
  const state = { blockApi: false, quiet: false };
  const card = (key, sel) => `cdf-pet-card[data-key="${key}"] ${sel}`;
  const has = (page, sel) => page.evaluate((q) => !!document.querySelector(q), sel);
  const lineText = (page, key) => page.evaluate((q) => document.querySelector(q)?.textContent?.replace(/\s+/g, ' ').trim() ?? null, card(key, '[data-testid="pet-growing-with"]'));
  const mentorText = (page, key) => page.evaluate((q) => document.querySelector(q)?.textContent?.replace(/\s+/g, ' ').trim() ?? null, card(key, '[data-testid="pet-mentor"]'));
  const lessons = [];
  try {
    for (const k of [A, B, ACT]) if (!orig.existing.has(k)) sql(`INSERT INTO "PetInstance" ("userId","entryKey",source) VALUES ('${S1}','${k}','ADMIN_GRANT')`);
    // Every other pet is adult, so only A and B can receive XP; the active pet is adult.
    sql(`UPDATE "PetInstance" SET xp=5000 WHERE "userId"='${S1}' AND "entryKey" NOT IN ('${A}','${B}')`);
    sql(`UPDATE "PetInstance" SET xp=300 WHERE "userId"='${S1}' AND "entryKey"='${A}'`);
    sql(`UPDATE "PetInstance" SET xp=100 WHERE "userId"='${S1}' AND "entryKey"='${B}'`);
    sql(`UPDATE "User" SET "activePetId"=(SELECT id FROM "PetInstance" WHERE "userId"='${S1}' AND "entryKey"='${ACT}'), "mentoredPetId"=NULL WHERE id='${S1}'`);
    must(xpOf(A) === 300 && xpOf(B) === 100 && xpOf(ACT) === 5000, 'seeded: active adult, baby A (300 XP), baby B (100 XP), no mentor choice');

    const cat = (await api('POST', '/categories', { slug: `p3-${tag}`, name: 'P3' })).body;
    const course = (await api('POST', '/courses', { slug: `p3-c-${tag}`, title: 'P3', categoryIds: [cat.id] })).body;
    courseId = course.id;
    const mod = (await api('POST', `/courses/${course.id}/modules`, { title: 'M' })).body;
    lessons.length = 0;
    for (const n of [1, 2]) {
      const l = (await api('POST', `/modules/${mod.id}/lessons`, { title: `L${n}`, type: 'READING', isFree: true, baseXp: 40, baseCoins: 4 })).body;
      await api('PATCH', `/lessons/${l.id}`, { contentJson: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: `p3 ${tag} ${n}` }] }] } });
      lessons.push(l);
    }
    await api('POST', `/courses/${course.id}/publish`, {});


    const page = await openPage(browser, { who: 'dev-student', reqs, errors, state });
    await visit(page, '/pets', card(A, '[data-testid="pet-mentor"]'));
    const actName = await page.$eval('[data-testid="pets-hero-name"]', (e) => e.textContent?.trim());
    must(/^Growing with \S/.test((await lineText(page, A)) ?? ''), 'the higher-XP baby (A) shows "Growing with <active>"', String(await lineText(page, A)));
    must((await lineText(page, A)) === `Growing with ${actName}`, 'the line names the active pet', `${await lineText(page, A)} vs ${actName}`);
    must((await has(page, card(B, '[data-testid="pet-mentor"]'))) && (await lineText(page, B)) === null, 'the other baby (B) is shown and has no "Growing with" line');
    must((await mentorText(page, A)) === 'Mentor this one' && (await mentorText(page, B)) === 'Mentor this one', 'A and B offer "Mentor this one"');
    must(!(await has(page, card(ACT, '[data-testid="pet-mentor"]'))), 'the active pet has no mentor button');
    const adultCards = await page.evaluate((a, b, act) => [...document.querySelectorAll('cdf-pet-card')].filter((c) => ![a, b, act].includes(c.getAttribute('data-key')) && c.querySelector('[data-testid="pet-mentor"]')).length, A, B, ACT);
    must(adultCards === 0, 'no mentor button on any adult pet', String(adultCards));
    const body = await page.evaluate(() => document.querySelector('ion-content')?.textContent ?? '');
    must(!/wasted|desperdi|expires|countdown|hurry|sad|triste|\bleft\b/i.test(body), 'no countdown or guilt wording on /pets');

    // Lesson 1 goes to A (highest XP among the babies).
    const a0 = xpOf(A), b0 = xpOf(B);
    const r1 = await completeLesson(page, lessons[0].id);
    must(r1.done, 'lesson 1 completed');
    must(xpOf(A) > a0 && xpOf(B) === b0, 'lesson 1: A grew, B did not', `A ${a0}->${xpOf(A)}, B ${b0}->${xpOf(B)}`);

    // Choose B.
    await visit(page, '/pets', card(B, '[data-testid="pet-mentor"]'));
    await page.evaluate((q) => document.querySelector(q)?.click(), card(B, '[data-testid="pet-mentor"] ion-button'));
    await page.waitForSelector(card(B, '[data-testid="pet-growing-with"]'), { timeout: 10_000 }).catch(() => fail('Growing with never moved to B'));
    must(mentored() === B, 'PUT /pets/mentored stored B', mentored());
    must((await has(page, card(A, '[data-testid="pet-mentor"]'))) && (await lineText(page, A)) === null && /^Growing with /.test((await lineText(page, B)) ?? ''), 'A is shown without the line and the line moved to B');
    must((await mentorText(page, B)) === 'Let it pick for me', 'B now offers "Let it pick for me"', String(await mentorText(page, B)));

    // Lesson 2 goes to B.
    const a1 = xpOf(A), b1 = xpOf(B);
    const r2 = await completeLesson(page, lessons[1].id);
    must(r2.done, 'lesson 2 completed');
    must(xpOf(B) > b1 && xpOf(A) === a1, 'lesson 2: B grew, A did not', `A ${a1}->${xpOf(A)}, B ${b1}->${xpOf(B)}`);

    // Back to automatic: A has more XP again.
    await visit(page, '/pets', card(B, '[data-testid="pet-mentor"]'));
    must(xpOf(A) > xpOf(B), 'A still has more XP than B (so automatic picks A)', `${xpOf(A)} vs ${xpOf(B)}`);
    await page.evaluate((q) => document.querySelector(q)?.click(), card(B, '[data-testid="pet-mentor"] ion-button'));
    await page.waitForSelector(card(A, '[data-testid="pet-growing-with"]'), { timeout: 10_000 }).catch(() => fail('Growing with never returned to A'));
    must(mentored() === '-', 'the choice is cleared in the database', mentored());
    must((await mentorText(page, B)) === 'Mentor this one', 'B offers "Mentor this one" again');

    // Offline: the button is disabled.
    const btnDisabled = () => page.evaluate((q) => document.querySelector(q)?.disabled ?? document.querySelector(q)?.hasAttribute('disabled'), card(B, '[data-testid="pet-mentor"] ion-button'));
    must((await btnDisabled()) === false, 'online: "Mentor this one" is enabled', String(await btnDisabled()));
    state.quiet = true;
    await page.setOfflineMode(true);
    await sleep(500);
    const dis = await page.evaluate((q) => document.querySelector(q)?.disabled ?? document.querySelector(q)?.hasAttribute('disabled'), card(B, '[data-testid="pet-mentor"] ion-button'));
    must(dis === true, 'offline: "Mentor this one" is disabled', String(dis));
    await page.setOfflineMode(false);
    state.quiet = false;
  } finally {
    // Put dev-student back: XP, inserted pet rows, active and mentor choice, the probe course.
    await browser.close();
    sql(`UPDATE "User" SET "mentoredPetId"=NULL WHERE id='${S1}'`);
    for (const [id, xp] of orig.xp) sql(`UPDATE "PetInstance" SET xp=${xp} WHERE id='${id}'`);
    sql(`UPDATE "User" SET "activePetId"=${orig.active ? `'${orig.active}'` : 'NULL'} WHERE id='${S1}'`);
    for (const k of [A, B, ACT]) if (!orig.existing.has(k)) sql(`DELETE FROM "PetInstance" WHERE "userId"='${S1}' AND "entryKey"='${k}'`);
    sql(`UPDATE "User" SET "mentoredPetId"=${orig.mentored ? `'${orig.mentored}'` : 'NULL'} WHERE id='${S1}'`);
    if (courseId) {
      const del = await api('DELETE', `/courses/${courseId}`);
      if (del.status >= 300) await api('POST', `/courses/${courseId}/archive`, {});
    }
    if (errors.length) console.error('  page errors so far:', errors.slice(0, 8).join(' | '));
  }
  must(errors.length === 0, 'no console or page errors', errors.slice(0, 5).join(' | '));
}

async function phase4() {
  console.log('\nPhase 4 — removal: a brand-new student, first run (430px)\n');
  if (!argPhase) await sleep(61_000); // phase 3 just used dev-student's request budget
  const N = 7000 + (Date.now() % 90_000);
  const who = `student${N}`, clerk = `dev-${who}`;
  const tag = Date.now().toString(36);
  const PET_NAME = 'Pipoca';
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
  const errors = [];
  const reqs = [];
  const state = { blockApi: false, quiet: false };
  let courseId = null;
  let catId = null;
  let uid = '';
  try {
    // The router config: no avatar route, and the catch-all is what answers /avatar.
    const routes = readFileSync(new URL('../../../apps/student/src/app/app.routes.ts', import.meta.url), 'utf8');
    must(!/path:\s*['"]avatar/.test(routes), 'the student router config has no avatar route');
    must(/path:\s*'\*\*',\s*redirectTo:\s*''/.test(routes), 'the catch-all redirects unknown paths home');

    // A published course with two free reading lessons.
    const cat = (await api('POST', '/categories', { slug: `p4-${tag}`, name: 'P4' })).body;
    catId = cat.id;
    const course = (await api('POST', '/courses', { slug: `p4-c-${tag}`, title: 'P4', categoryIds: [cat.id] })).body;
    courseId = course.id;
    const mod = (await api('POST', `/courses/${course.id}/modules`, { title: 'M' })).body;
    const lessons = [];
    for (const n of [1, 2]) {
      const l = (await api('POST', `/modules/${mod.id}/lessons`, { title: `L${n}`, type: 'READING', isFree: true, baseXp: 40, baseCoins: 4 })).body;
      await api('PATCH', `/lessons/${l.id}`, { contentJson: { type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: `p4 ${tag} ${n}` }] }] } });
      lessons.push(l);
    }
    await api('POST', `/courses/${course.id}/publish`, {});

    // The new user exists after its first request; give it a birth date so the age gate is out of the way.
    const me = await api('GET', '/me', null, who);
    uid = me.body?.id ?? '';
    must(me.status === 200 && !!uid, 'a brand-new dev user is created on its first request', `${me.status}`);
    sql(`UPDATE "User" SET "birthDate"='1995-05-05', coins=5000 WHERE id='${uid}'`);
    must(sql(`SELECT count(*) FROM "PetInstance" WHERE "userId"='${uid}'`) === '0', 'the new user starts with no pet');

    const page = await openPage(browser, { who: clerk, reqs, errors, state });

    // Onboarding (the Today flow): skip through to Today.
    await visit(page, '/today', '[data-testid="onboarding"]');
    must(!!(await page.$('[data-testid="onboarding"]')), 'first run shows the onboarding flow on Today');
    must(!(await page.$('[data-testid="onboarding-birth-date"]')), 'the age gate is not asked again (birth date on file)');
    await page.evaluate(() => [...document.querySelectorAll('[data-testid="onboarding"] ion-button, [data-testid="onboarding"] button')].find((b) => /^Skip$/i.test(b.textContent?.trim() ?? ''))?.click());
    const left = await page.waitForFunction(() => !document.querySelector('[data-testid="onboarding"]'), { timeout: 10_000 }).then(() => true).catch(() => false);
    must(left, 'Skip leaves the onboarding flow');
    must(!(await page.$('[data-testid="starter-nest"]')), 'no starter nest before the first lesson');

    // First lesson, then the starter nest opens on Today.
    await budget(clerk);
    await visit(page, `/lessons/${lessons[0].id}`, '[data-testid="lesson-complete-btn"]');
    await page.evaluate(() => document.querySelector('[data-testid="lesson-complete-btn"] ion-button')?.click());
    const done = await page.waitForSelector('[data-testid="lesson-completed"]', { timeout: 12_000 }).then(() => true).catch(() => false);
    must(done, 'the first lesson completes');
    await goToday(page);
    const nestOpen = await page.waitForSelector('[data-testid="starter-nest"] [data-testid="nest-candidate"]', { timeout: 15_000 }).then(() => true).catch(() => false);
    must(nestOpen, 'the starter nest opens on Today after the first lesson');
    const cands = await page.$$eval('[data-testid="starter-nest"] [data-testid="nest-candidate"]', (e) => e.length);
    must(cands === 3, 'the starter nest offers 3 candidates', String(cands));

    // Adopt and name.
    await page.evaluate(() => document.querySelector('[data-testid="starter-nest"] [data-testid="nest-adopt"] ion-button')?.click());
    const naming = await page.waitForSelector('[data-testid="nest-naming"]', { timeout: 10_000 }).then(() => true).catch(() => false);
    must(naming, 'adopting asks for a name');
    if (naming) {
      await page.waitForSelector('input[data-testid="nest-name-input"]', { timeout: 8_000 });
      // Fill the field the way the browser reports typing: set the value, then fire `input`.
      await sleep(600);
      const typed = await page.$eval('input[data-testid="nest-name-input"]', (e, v) => { e.focus(); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); return e.value; }, PET_NAME);
      must(typed === PET_NAME, 'the name is typed into the input', typed);
      await page.evaluate(() => document.querySelector('[data-testid="nest-name-confirm"] ion-button')?.click());
    }
    const celebrated = await page.waitForSelector('[data-testid="nest-celebration"]', { timeout: 12_000 }).then(() => true).catch(() => false);
    must(celebrated, 'the adoption celebration shows');
    await page.evaluate(() => document.querySelector('[data-testid="nest-done"] ion-button')?.click());
    let adopted = '';
    for (let i = 0; i < 20 && !adopted.endsWith(`|${PET_NAME}`); i += 1) {
      await sleep(500);
      adopted = sql(`SELECT p."entryKey"||'|'||coalesce(p.nickname,'') FROM "User" u JOIN "PetInstance" p ON p.id=u."activePetId" WHERE u.id='${uid}'`);
    }
    must(adopted.endsWith(`|${PET_NAME}`), 'the adopted pet is active and carries the name', adopted);

    // Today: the scene portrait of the new pet, in the hero (not the shell badge).
    await visit(page, '/today', 'a.hero__portrait cdf-pet-portrait');
    const scene = await page.evaluate(() => {
      const p = document.querySelector('a.hero__portrait cdf-pet-portrait');
      return { variant: p?.getAttribute('data-variant'), pet: !!p?.querySelector('.cdf-pet'), href: p?.closest('a')?.getAttribute('href') };
    });
    must(scene.variant === 'scene' && scene.pet && scene.href === '/pets', 'Today shows the scene portrait of the pet, linking to /pets', JSON.stringify(scene));
    must(await noHuman(page), 'Today: no human avatar');

    // Shop: buy a habitat.
    await visit(page, '/shop', '[data-testid="shop-grid"] .cdf-shop__tile');
    await page.evaluate(() => [...document.querySelectorAll('[data-testid="slot-filters"] button')].find((c) => c.textContent?.trim() === 'Background')?.click());
    await sleep(600);
    const habitatId = sql(`SELECT id FROM "Item" WHERE slug='habitat-jungle'`);
    let clicked = false;
    for (let i = 0; i < 40 && !clicked; i += 1) {
      clicked = await page.evaluate(() => {
        const tile = [...document.querySelectorAll('[data-testid="shop-grid"] .cdf-shop__tile')].find((t) => t.querySelector('.cdf-shop__name')?.textContent?.trim() === 'Jungle');
        const btn = tile?.querySelector('button.cdf-shop__art');
        btn?.click();
        return !!btn;
      });
      if (!clicked) { await page.evaluate(() => { const v = document.querySelector('[data-testid="shop-grid"] .cdf-shop__viewport'); if (v) v.scrollTop += 180; }); await sleep(120); }
    }
    must(clicked, 'the Jungle habitat tile is in the shop');
    await page.waitForSelector('[data-testid="item-sheet"]', { timeout: 8_000 }).catch(() => {});
    await page.evaluate(() => document.querySelector('[data-testid="buy-btn"] ion-button')?.click());
    let have = '0';
    for (let i = 0; i < 24 && have !== '1'; i += 1) {
      await sleep(500);
      have = sql(`SELECT count(*) FROM "UserItem" WHERE "userId"='${uid}' AND "itemId"='${habitatId}'`);
    }
    must(have === '1', 'buying the habitat through the sheet puts it in the new user\'s inventory', have);

    // League: the user's own badge row has the pet.
    await visit(page, '/league', `.lg__portrait[data-user-id="${uid}"] cdf-pet-portrait`);
    const badge = await rowBadge(page, uid);
    must(!!badge && badge.pet && badge.w === 32, 'league: the own row has a 32 px pet badge', JSON.stringify(badge));
    must(await noHuman(page, 'ion-content'), 'League: no human avatar');

    // Public profile, seen by another student.
    const other = await openPage(browser, { who: 'dev-student1', reqs, errors, state });
    await visit(other, `/u/${uid}`, '[data-testid="profile-hero"] cdf-pet-portrait');
    const pub = await other.evaluate(() => {
      const hero = document.querySelector('[data-testid="profile-hero"]');
      return { pet: !!hero?.querySelector('cdf-pet-portrait .cdf-pet'), text: hero?.textContent ?? '' };
    });
    must(pub.pet, 'the public profile draws the new pet', JSON.stringify(pub).slice(0, 160));
    must(pub.text.includes(PET_NAME), 'the public profile shows the pet nickname', pub.text.slice(0, 120));
    must(await noHuman(other, '[data-testid="profile-hero"]'), 'Public profile: no human avatar');
    await other.close();

    // /avatar is gone: the catch-all lands on Today.
    await budget(clerk);
    await page.goto(`${STU}/avatar`, { waitUntil: 'networkidle2' });
    await sleep(500);
    must(new URL(page.url()).pathname === '/today', '/avatar lands on Today (catch-all)', page.url());

    // Streak 99 -> one lesson -> the 100-day habitat.
    sql(`UPDATE "Streak" SET "currentDays"=99, "longestDays"=99, "lastActivityDate"=((now() at time zone (SELECT timezone FROM "User" WHERE id='${uid}'))::date - 1) WHERE "userId"='${uid}'`);
    must(sql(`SELECT "currentDays" FROM "Streak" WHERE "userId"='${uid}'`) === '99', 'sql: the streak is 99');
    await budget(clerk);
    await visit(page, `/lessons/${lessons[1].id}`, '[data-testid="lesson-complete-btn"]');
    await page.evaluate(() => document.querySelector('[data-testid="lesson-complete-btn"] ion-button')?.click());
    const done2 = await page.waitForSelector('[data-testid="lesson-completed"]', { timeout: 12_000 }).then(() => true).catch(() => false);
    must(done2, 'the next lesson completes in the browser');
    let streak = '99';
    for (let i = 0; i < 40 && streak !== '100'; i += 1) {
      await sleep(500);
      streak = sql(`SELECT "currentDays" FROM "Streak" WHERE "userId"='${uid}'`);
    }
    must(streak === '100', 'the streak reaches 100', streak);
    const ember = sql(`SELECT count(*) FROM "UserItem" ui JOIN "Item" i ON i.id=ui."itemId" WHERE ui."userId"='${uid}' AND i.slug='streak-100-ember-habitat'`);
    must(ember === '1', 'the 100-day streak granted streak-100-ember-habitat', ember);

    // LGPD export.
    const exp = await api('GET', '/me/export', null, who);
    const flat = exp.text;
    must(exp.status === 200 && /"identityColor"/.test(flat), 'the LGPD export downloads and has identityColor', `${exp.status}`);
    must(!/avatarConfig|"avatar"/.test(flat), 'the export has no avatar keys');
  } finally {
    await browser.close();
    // Remove what the probe created: the new user (cascades) and the probe course.
    if (uid) {
      try { sql(`DELETE FROM "User" WHERE id='${uid}'`); } catch { console.error(`  note: could not delete the probe user ${clerk}; it is harmless`); }
    }
    if (courseId) {
      const del = await api('DELETE', `/courses/${courseId}`);
      if (del.status >= 300) await api('POST', `/courses/${courseId}/archive`, {});
    }
    if (catId) await api('DELETE', `/categories/${catId}`);
    if (errors.length) console.error('  page errors so far:', errors.slice(0, 8).join(' | '));
  }
  must(errors.length === 0, 'no console or page errors', errors.slice(0, 5).join(' | '));
}

if (!argPhase || argPhase === 1) await phase1();
if (!argPhase || argPhase === 2) await phase2();
if (!argPhase || argPhase === 3) await phase3();
if (!argPhase || argPhase === 4) await phase4();
console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL PASS');
process.exit(failures ? 1 : 0);
