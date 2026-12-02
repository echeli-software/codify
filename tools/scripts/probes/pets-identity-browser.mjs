#!/usr/bin/env node
/**
 * Pets-identity browser probe. Sections are cumulative per phase:
 *   node tools/scripts/probes/pets-identity-browser.mjs [--phase=1]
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
 */

import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import puppeteer from '../../../node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js';

const STU = 'http://localhost:4201';
const phase = Number((process.argv.find((a) => a.startsWith('--phase=')) ?? '--phase=1').slice(8));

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
    // league/last-week answers 404 when there is no previous week: expected, not a defect.
    page.on('response', (r) => {
      if (r.status() >= 400 && !/\/league\/last-week/.test(r.url())) errors.push(`http ${r.status()}: ${r.url()}`);
    });
    await page.goto(`${STU}/login`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => {
      localStorage.setItem('codify.auth.user', JSON.stringify({ id: 'dev-student', email: 'student@codify.local', displayName: 'student', role: 'STUDENT', avatarUrl: null, locale: 'en' }));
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
    await sleep(15_000);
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

if (phase >= 1) await phase1();
console.log(failures ? `\n${failures} FAILURE(S)` : '\nALL PASS');
process.exit(failures ? 1 : 0);
