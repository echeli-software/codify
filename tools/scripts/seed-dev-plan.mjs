#!/usr/bin/env node
/**
 * Seed one subscription plan for local development and QA, through the admin
 * API: "Codify Pro", all access, 7-day trial, USD and BRL prices (the BRL
 * annual price takes installments), synced to the dev Stripe stub. Without a
 * plan the Subscription page and the paywall have nothing to show.
 *
 * The amounts are the examples from docs/09, not launch prices: plans and
 * prices for production are set in the admin (release checklist §9).
 * Idempotent: an existing `codify-pro` plan is left as it is.
 *
 *   node tools/scripts/seed-dev-plan.mjs
 *
 * Environment: API_URL (default http://localhost:3000/api) and SEED_TOKEN
 * (default dev-token-admin).
 */

const API = process.env.API_URL || 'http://localhost:3000/api';
const AUTH = `Bearer ${process.env.SEED_TOKEN || 'dev-token-admin'}`;

async function api(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      authorization: AUTH,
      'idempotency-key': crypto.randomUUID(),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* not JSON */
  }
  return { status: res.status, body: json, raw: text };
}

const PLAN = {
  slug: 'codify-pro',
  name: 'Codify Pro',
  tagline: 'Every course, every lesson.',
  description:
    'All courses and lessons, offline downloads and premium cosmetics.',
  isAllAccess: true,
  trialDays: 7,
  prices: [
    { currency: 'USD', amountCents: 999, period: 'MONTHLY' },
    { currency: 'USD', amountCents: 9990, period: 'ANNUAL' },
    { currency: 'BRL', amountCents: 3990, period: 'MONTHLY' },
    {
      currency: 'BRL',
      amountCents: 47880,
      period: 'ANNUAL',
      maxInstallments: 12,
    },
  ],
};
const PT_BR = {
  name: 'Codify Pro',
  tagline: 'Todos os cursos, todas as aulas.',
  description:
    'Todos os cursos e aulas, downloads offline e itens premium para o pet.',
};

async function main() {
  console.log(`Seeding the dev plan → ${API}\n`);
  const list = await api('GET', '/plans');
  let plan = (list.body?.items ?? []).find((p) => p.slug === PLAN.slug);
  if (plan) console.log(`  plan ${PLAN.slug}: exists`);
  else {
    const created = await api('POST', '/plans', PLAN);
    if (created.status !== 201) {
      console.error(
        `  plan ${PLAN.slug}: ERR ${created.status} ${created.raw}`,
      );
      process.exit(1);
    }
    plan = created.body;
    console.log(`  plan ${PLAN.slug}: created (${plan.prices.length} prices)`);
  }

  if (!plan.syncedToStripe) {
    const synced = await api('POST', `/plans/${plan.id}/sync-stripe`, {});
    console.log(
      `  stripe sync: ${synced.status < 300 ? 'ok' : `ERR ${synced.status} ${synced.raw}`}`,
    );
  }

  const tr = await api('PUT', '/admin/translations', {
    items: Object.entries(PT_BR).map(([field, value]) => ({
      entityType: 'PLAN',
      entityId: plan.id,
      field,
      locale: 'pt-BR',
      value,
    })),
  });
  console.log(
    `  pt-BR translations: ${tr.status < 300 ? 'ok' : `ERR ${tr.status} ${tr.raw}`}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
