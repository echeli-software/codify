#!/usr/bin/env node
/**
 * Seed the shop catalog via the admin API: the 48-item pet cosmetics catalog
 * from `shop-catalog.json` (habitats, frames, pet accessories, tricks; en-US
 * source + pt-BR translations). Seasonal habitats carry `seasonEventKey`
 * (the PetEvent that sells them) and are limited drops with no stored dates.
 * Idempotent: items/categories that 409 are skipped (existing rows are never
 * updated); translations are upserts.
 *
 * `--dry` prints the item bodies (one JSON line each) without calling the API.
 *
 * Not here on purpose: the exclusive streak cosmetics (category
 * `streak-rewards`, items `streak-30-flame-frame`, `streak-100-ember-habitat`),
 * the default multipliers (PREMIUM_DEFAULT,
 * STREAK_TIER), starter quest templates and starter badges — those come
 * from the `20261108120000_gamification_defaults` migration, so every
 * database (dev, CI, prod) has them without running this script.
 *
 *   node tools/scripts/seed-shop.mjs [--dry]
 */

import { readFileSync } from 'node:fs';

const API = process.env.API_URL || 'http://localhost:3000/api';
const ADMIN = 'Bearer dev-token-admin';

async function api(method, path, body) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: {
        'content-type': 'application/json',
        authorization: ADMIN,
        'idempotency-key': crypto.randomUUID(),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    // Dev rate limiter: wait out the indicated delay and retry.
    if (res.status === 429 && attempt < 8) {
      const wait = Number(res.headers.get('retry-after')) || 5;
      await new Promise((r) => setTimeout(r, wait * 1000));
      continue;
    }
    return {
      status: res.status,
      body: await res.text().then((t) => (t ? JSON.parse(t) : null)),
    };
  }
}

// ITEM_CATEGORY: `name` is the en-US source; pt-BR goes in as a translation.
const CATEGORIES = [
  { slug: 'habitats', name: 'Habitats', ptBR: 'Habitats' },
  { slug: 'frames', name: 'Frames', ptBR: 'Molduras' },
  {
    slug: 'pet-accessories',
    name: 'Pet accessories',
    ptBR: 'Acessórios de pet',
  },
  { slug: 'tricks', name: 'Tricks', ptBR: 'Truques' },
];

// The pet cosmetics catalog: single source shared with the domain tests.
const CATALOG = JSON.parse(
  readFileSync(new URL('./shop-catalog.json', import.meta.url), 'utf8'),
);

function catalogItems() {
  return CATALOG.map((c) => ({
    body: {
      slug: c.slug,
      name: c.name,
      description: c.description,
      slot: c.slot,
      categorySlug: c.category,
      rarity: c.rarity,
      costCoins: c.costCoins,
      spriteAssetId: c.token,
      requiredLevel: c.requiredLevel,
      isPremiumOnly: c.isPremiumOnly,
      isLimitedDrop: !!(c.isLimitedDrop || c.seasonEventKey),
      ...(c.seasonEventKey ? { seasonEventKey: c.seasonEventKey } : {}),
      // Non-seasonal limited drops (the founder frame) keep a fixed window.
      ...(c.isLimitedDrop && !c.seasonEventKey
        ? {
            dropStartsAt: '2026-01-01T00:00:00Z',
            dropEndsAt: '2027-01-01T00:00:00Z',
          }
        : {}),
    },
    namePt: c.namePt,
    descriptionPt: c.descriptionPt,
  }));
}

async function main() {
  const dry = process.argv.includes('--dry');
  if (dry) {
    for (const c of CATEGORIES) console.log(`category ${c.slug}`);
    for (const { body } of catalogItems()) console.log(JSON.stringify(body));
    return;
  }
  console.log(`Seeding shop catalog → ${API}\n`);
  for (const c of CATEGORIES) {
    const r = await api('POST', '/item-categories', {
      slug: c.slug,
      name: c.name,
    });
    console.log(
      `  category ${c.slug}: ${r.status === 201 ? 'created' : r.status === 409 ? 'exists' : `ERR ${r.status}`}`,
    );
  }

  const all = catalogItems();
  let created = 0;
  let skipped = 0;
  for (const { body } of all) {
    const r = await api('POST', '/items', body);
    if (r.status === 201) created += 1;
    else {
      skipped += 1;
      if (r.status !== 409)
        console.error(
          `  ITEM ERR ${body.slug}: ${r.status} ${JSON.stringify(r.body)}`,
        );
    }
  }
  console.log(
    `\nItems: ${created} created, ${skipped} skipped (existing/err). Total catalog: ${all.length} cosmetics.`,
  );

  // pt-BR translations (the en-US text above is the column source).
  const list = await api('GET', '/items');
  const idBySlug = new Map((list.body ?? []).map((i) => [i.slug, i.id]));
  const translations = [];
  for (const c of CATEGORIES)
    if (c.ptBR)
      translations.push({
        entityType: 'ITEM_CATEGORY',
        entityId: c.slug,
        field: 'name',
        locale: 'pt-BR',
        value: c.ptBR,
      });
  for (const { body, namePt, descriptionPt } of all) {
    const id = idBySlug.get(body.slug);
    if (!id) {
      console.error(`  no id for ${body.slug}; translation skipped`);
      continue;
    }
    translations.push(
      {
        entityType: 'ITEM',
        entityId: id,
        field: 'name',
        locale: 'pt-BR',
        value: namePt,
      },
      {
        entityType: 'ITEM',
        entityId: id,
        field: 'description',
        locale: 'pt-BR',
        value: descriptionPt,
      },
    );
  }
  let updated = 0;
  for (let i = 0; i < translations.length; i += 100) {
    const r = await api('PUT', '/admin/translations', {
      items: translations.slice(i, i + 100),
    });
    if (r.status !== 200)
      console.error(`  TRANSLATIONS ERR ${r.status} ${JSON.stringify(r.body)}`);
    else updated += r.body.updated;
  }
  console.log(
    `Translations: ${updated} upserted (${translations.length} sent).`,
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
