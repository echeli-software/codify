// Seed the 8 curated featured categories for the onboarding interest picker.
// Idempotent: skips slugs that already exist (409). Requires the API running.
//   node tools/scripts/seed-interest-topics.mjs
const API = process.env.API_URL || 'http://localhost:3000/api';
const ADMIN = 'Bearer dev-token-admin';

async function api(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'content-type': 'application/json', authorization: ADMIN, 'idempotency-key': crypto.randomUUID() },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.text().then((t) => (t ? JSON.parse(t) : null)) };
}

const TOPICS = [
  { slug: 'frontend',    name: 'Frontend',    iconName: 'apps',         colorToken: 'primary' },
  { slug: 'backend',     name: 'Backend',     iconName: 'chip',         colorToken: 'success' },
  { slug: 'mobile',      name: 'Mobile',      iconName: 'apps-outline', colorToken: 'tertiary' },
  { slug: 'ai-llms',     name: 'AI & LLMs',   iconName: 'sparkles',     colorToken: 'warning' },
  { slug: 'data',        name: 'Data',        iconName: 'podium',       colorToken: 'primary' },
  { slug: 'devops',      name: 'DevOps',      iconName: 'settings',     colorToken: 'medium' },
  { slug: 'security',    name: 'Security',    iconName: 'shield',       colorToken: 'danger' },
  { slug: 'soft-skills', name: 'Soft skills', iconName: 'person-circle', colorToken: 'tertiary' },
];

async function main() {
  for (const t of TOPICS) {
    const res = await api('POST', '/categories', { ...t, featured: true });
    if (res.status === 201) console.log(`✓ created ${t.slug}`);
    else if (res.status === 409) console.log(`• exists  ${t.slug} (skipped)`);
    else throw new Error(`POST /categories ${t.slug} → ${res.status}: ${JSON.stringify(res.body)}`);
  }
  console.log('Done.');
}
main().catch((e) => { console.error('❌', e.message); process.exit(1); });
