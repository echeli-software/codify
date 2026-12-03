#!/usr/bin/env node
/**
 * Phase 8 browser probe — shop buy → equip in the /pets Look panel + admin items.
 *
 * Requires API (:3000), student (:4201), admin (:4202), and a seeded catalog
 * (run tools/scripts/seed-shop.mjs first).
 *
 *   1. Reset dev-student, give 1000 coins.
 *   2. STUDENT Shop: filter to Background, buy the Jungle habitat through the
 *      item sheet → coin balance drops and the item is owned.
 *   3. STUDENT /pets Look: the habitat is offered; equip it → the option is
 *      pressed and an EquippedItem row exists.
 *   4. ADMIN Items page boots; creating a habitat through the form appends a row.
 */

import { execSync } from 'node:child_process';
import puppeteer from '../../../node_modules/puppeteer/lib/esm/puppeteer/puppeteer.js';

const STU = 'http://localhost:4201';
const ADM = 'http://localhost:4202';

const tag = Date.now().toString(36);
let failures = 0;
const fail = (m) => { failures += 1; console.error('  FAIL:', m); };
const ok = (m) => console.log('  OK:', m);
const must = (c, l, ctx = '') => (c ? ok(l) : fail(`${l} — ${ctx}`));
function sql(q) {
  return execSync(`docker exec codify-postgres psql -U codify -d codify_dev -A -t -c "${q.replace(/"/g, '\\"')}"`, { encoding: 'utf8' }).trim();
}
async function authptr(page, role) {
  await page.evaluate((r) => {
    localStorage.setItem('codify.auth.user', JSON.stringify({ id: `dev-${r}`, email: `${r}@codify.local`, displayName: r, role: r.toUpperCase(), locale: 'pt-BR' }));
    localStorage.setItem('codify.auth.token', JSON.stringify({ token: `dev-token-${r}`, expiresAt: null }));
  }, role);
}

console.log(`Phase 8 browser probe — tag ${tag}\n`);

// 1. Reset student with coins
const uid = `(SELECT id FROM "User" WHERE "clerkId"='dev-student')`;
for (const t of ['EquippedItem', 'UserItem', 'CoinTransaction', 'XpEvent']) sql(`DELETE FROM "${t}" WHERE "userId" IN ${uid}`);
sql(`UPDATE "User" SET coins=1000, "totalXp"=0 WHERE "clerkId"='dev-student'`);
ok('reset dev-student (1000 coins)');

const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('   [pageerror]', String(e).slice(0, 160)));

  // 2. Shop: buy a hat
  await page.goto(`${STU}/login`, { waitUntil: 'domcontentloaded' });
  await authptr(page, 'student');
  await page.goto(`${STU}/shop`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('[data-testid="shop-grid"]', { timeout: 12_000 }).catch(() => {});
  must(!!(await page.$('[data-testid="shop-grid"]')), 'shop grid renders', '');

  // Limited-drop section + a plain date (no countdown) + premium badge (seeded founding/premium items).
  const limitedOk = await page.$('[data-testid="limited-section"]');
  must(!!limitedOk, 'limited-drop section pinned at top', '');
  must(!(await page.$('[data-testid="limited-countdown"]')), 'no limited-drop countdown element', '');
  const dateNote = await page.$eval('[data-testid="limited-section"] .cdf-shop__note', (el) => el.textContent || '').catch(() => '');
  must(/(Available until|Disponível até) (\d{1,2} \w{3,5}|\w{3,5} \d{1,2})\./.test(dateNote) && !/\bin \d+/i.test(dateNote), 'limited drop shows a plain date', JSON.stringify(dateNote.trim()));
  must(!!(await page.$('[data-testid="premium-filter"]')), 'the shop offers a premium-only filter', '');

  // Filter to Background; buy the Jungle habitat through its item sheet.
  const habitatId = sql(`SELECT id FROM "Item" WHERE slug='habitat-jungle'`);
  must(!!habitatId, 'seeded habitat-jungle exists (run seed-shop.mjs)', '');
  await page.evaluate(() => [...document.querySelectorAll('[data-testid="slot-filters"] button')].find((c) => c.textContent?.trim() === 'Background')?.click());
  await page.waitForFunction(() => document.querySelector('.cdf-shop__tile'), { timeout: 12_000 }).catch(() => {});
    // The grid is virtual: scroll its viewport until the tile is rendered.
  let clicked = false;
  for (let i = 0; i < 40 && !clicked; i += 1) {
    clicked = await page.evaluate(() => {
      const tile = [...document.querySelectorAll('[data-testid="shop-grid"] .cdf-shop__tile')].find((t) => t.querySelector('.cdf-shop__name')?.textContent?.trim() === 'Jungle');
      const btn = tile?.querySelector('button.cdf-shop__art');
      btn?.click();
      return !!btn;
    });
    if (!clicked) {
      await page.evaluate(() => { const v = document.querySelector('[data-testid="shop-grid"] .cdf-shop__viewport'); if (v) v.scrollTop += 180; });
      await new Promise((r) => setTimeout(r, 120));
    }
  }
  must(clicked, 'the Jungle habitat tile is in the shop', '');
  if (clicked) {
    await page.waitForSelector('[data-testid="item-sheet"]', { timeout: 8_000 }).catch(() => {});
    await page.evaluate(() => document.querySelector('[data-testid="buy-btn"] ion-button')?.click());
    let have = '0';
    for (let i = 0; i < 24 && have !== '1'; i += 1) {
      await new Promise((r) => setTimeout(r, 500));
      have = sql(`SELECT count(*) FROM "UserItem" WHERE "itemId"='${habitatId}' AND "userId" IN ${uid}`);
    }
    must(have === '1', 'buying the habitat through the sheet creates the inventory row', have);
    const coinsAfter = Number(sql(`SELECT coins FROM "User" WHERE "clerkId"='dev-student'`));
    must(coinsAfter < 1000, 'the coin balance dropped', `after=${coinsAfter}`);
  }

  // 3. /pets Look: equip the habitat
  await page.goto(`${STU}/pets`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('[data-testid="look-panel"]', { timeout: 15_000 }).catch(() => {});
  const optSel = `[data-testid="look-panel"] [data-slot="BACKGROUND"] [data-option="${habitatId}"]`;
  must(!!(await page.$(optSel)), 'the bought habitat is offered in Look', '');
  await page.evaluate((sel) => document.querySelector(sel)?.click(), optSel);
  const pressed = await page
    .waitForFunction((sel) => document.querySelector(sel)?.getAttribute('aria-pressed') === 'true', { timeout: 8_000 }, optSel)
    .then(() => true)
    .catch(() => false);
  must(pressed, 'picking the habitat marks it pressed', '');
  let eq = '0';
  for (let i = 0; i < 20 && eq !== '1'; i += 1) {
    await new Promise((r) => setTimeout(r, 500));
    eq = sql(`SELECT count(*) FROM "EquippedItem" WHERE "itemId"='${habitatId}' AND "userId" IN ${uid}`);
  }
  must(eq === '1', 'the habitat is persisted as equipped', eq);

  // 4. Admin Items page
  await page.goto(`${ADM}/login`, { waitUntil: 'domcontentloaded' });
  await authptr(page, 'admin');
  await page.goto(`${ADM}/items`, { waitUntil: 'networkidle2' });
  const sectionOk = await page.waitForSelector('[data-testid="new-item"]', { timeout: 12_000 }).then(() => true).catch(() => false);
  must(sectionOk, 'admin Items page boots', '');
  if (sectionOk) {
    const countRows = () => page.evaluate(() => document.querySelectorAll('table tbody tr, .rows li').length);
    const before = await countRows();
    must(before > 0, 'the seeded catalog is listed', `rows=${before}`);
    await page.waitForFunction(() => { const b = document.querySelector('[data-testid="new-item"] button'); return !!b && b.getBoundingClientRect().width > 0; }, { timeout: 10_000 });
    await page.evaluate(() => document.querySelector('[data-testid="new-item"] button').click());
    await page.waitForSelector('[data-testid="item-slug"] input', { timeout: 8_000 });
    await page.type('[data-testid="item-slug"] input', `probe-item-${tag}`);
    await page.type('#item-name', `Probe Item ${tag}`);
    // The default new item is a BACKGROUND / habitat: pick the habitat + a category.
    await page.select('[data-testid="item-habitat"]', 'sky');
    await page.evaluate(() => { const s = document.querySelector('#item-cat'); if (s && s.options && s.options.length > 1) { s.selectedIndex = 1; s.dispatchEvent(new Event('change', { bubbles: true })); } });
    await page.evaluate(() => document.querySelector('[data-testid="save-item"] button').click());
    const grew = await page.waitForFunction((n) => document.querySelectorAll('table tbody tr, .rows li').length > n, { timeout: 10_000 }, before).then(() => true).catch(() => false);
    const created = sql(`SELECT count(*) FROM "Item" WHERE slug='probe-item-${tag}'`);
    must(created === '1', 'creating an item via the form persists it', `grew=${grew}`);
  }
} finally {
  sql(`DELETE FROM "Item" WHERE slug='probe-item-${tag}'`);
  await browser.close();
}

console.log(`\n${failures === 0 ? '✅ PASS' : `❌ ${failures} FAILURE(S)`}`);
process.exit(failures === 0 ? 0 : 1);
