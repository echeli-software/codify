#!/usr/bin/env node
/**
 * Seed the shop catalog via the admin API: the Avatar 2.0 part items (48,
 * six collections, en-US source + pt-BR translations), the Pets 2.0 pet
 * accessories (`petacc:<key>`, category `pet-accessories`), plus the legacy
 * FRAME items. (The emoji PET items were removed by Pets 2.0.)
 * Idempotent: items/categories that 409 are skipped; translations are
 * upserts.
 *
 * Not here on purpose: the exclusive streak cosmetics (category
 * `streak-rewards`, items `streak-30-flame-frame`, `streak-100-blaze-hat`),
 * the default multipliers (PREMIUM_DEFAULT,
 * STREAK_TIER), starter quest templates and starter badges — those come
 * from the `20261108120000_gamification_defaults` migration, so every
 * database (dev, CI, prod) has them without running this script.
 *
 *   node tools/scripts/seed-shop.mjs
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
  { slug: 'animals', name: 'Animals' },
  { slug: 'scifi', name: 'Sci-fi' },
  { slug: 'dev-culture', name: 'Dev culture' },
  { slug: 'brazilian-flair', name: 'Brazilian flair' },
  { slug: 'founding', name: 'Founding Codifier' },
  { slug: 'basics', name: 'Basics', ptBR: 'Básicos' },
  { slug: 'medieval', name: 'Medieval', ptBR: 'Medieval' },
  { slug: 'futuristic', name: 'Futuristic', ptBR: 'Futurista' },
  { slug: 'gamer', name: 'Gamer', ptBR: 'Gamer' },
  { slug: 'music', name: 'Music', ptBR: 'Música' },
  { slug: 'world', name: 'Around the World', ptBR: 'Ao redor do mundo' },
  {
    slug: 'pet-accessories',
    name: 'Pet accessories',
    ptBR: 'Acessórios de pet',
  },
];

// Pets 2.0 shop accessories, worn by a pet (PUT /pets/:key/accessory), never
// by the avatar. Keys = PET_SHOP_ACCESSORY_KEYS (@codify/domain), checked by
// libs/domain/src/lib/avatar-parts.spec.ts.
// [key, name en-US, name pt-BR, description en-US, description pt-BR]
const PET_ACCESSORIES = [
  [
    'laco',
    'Bow',
    'Laço',
    'A neat bow for your pet.',
    'Um laço caprichado para o seu pet.',
  ],
  [
    'flor',
    'Flower',
    'Flor',
    'A little flower to wear.',
    'Uma florzinha para enfeitar.',
  ],
  [
    'estrela',
    'Star clip',
    'Presilha de estrela',
    'A shiny star clip.',
    'Uma presilha de estrela brilhante.',
  ],
  [
    'coroa',
    'Tiny crown',
    'Coroinha',
    'A tiny crown for a royal pet.',
    'Uma coroinha para um pet da realeza.',
  ],
];

function petAccessoryItems() {
  return PET_ACCESSORIES.map(
    ([key, name, namePt, description, descriptionPt]) => ({
      body: {
        slug: `pet-acc-${key}`,
        name,
        description,
        slot: 'PET_ACCESSORY',
        categorySlug: 'pet-accessories',
        rarity: 'UNCOMMON',
        costCoins: 150,
        spriteAssetId: `petacc:${key}`,
        requiredLevel: 1,
        isPremiumOnly: false,
        isLimitedDrop: false,
      },
      namePt,
      descriptionPt,
    }),
  );
}

// Legacy items: the FRAME ring colours.
// [slug, name, slot, category, rarity, cost, emoji, {opts}]
const LEGACY_ITEMS = [
  [
    'frame-gold',
    'Gold Circle',
    'FRAME',
    'basics',
    'RARE',
    700,
    null,
    { color: '#ffd700' },
  ],
  [
    'frame-wood',
    'Wood Square',
    'FRAME',
    'basics',
    'UNCOMMON',
    300,
    null,
    { color: '#8b5a2b' },
  ],
  [
    'frame-neon',
    'Neon',
    'FRAME',
    'scifi',
    'EPIC',
    1400,
    null,
    { color: '#39ff14' },
  ],
  [
    'frame-green',
    'Verde-Amarelo',
    'FRAME',
    'brazilian-flair',
    'RARE',
    650,
    null,
    { color: '#009c3b' },
  ],
  [
    'frame-legendary',
    'Mythic Aura',
    'FRAME',
    'founding',
    'LEGENDARY',
    5000,
    null,
    { color: '#b14aff', requiredLevel: 30 },
  ],
  [
    'founding-frame',
    'Founder Frame',
    'FRAME',
    'founding',
    'LEGENDARY',
    2000,
    null,
    { color: '#caa64a', limited: true },
  ],
];

// Part keys/slots/collections — verified against AVATAR_PARTS by
// libs/domain/src/lib/avatar-parts.spec.ts.
const PART_KEYS = JSON.parse(
  readFileSync(new URL('./avatar-part-keys.json', import.meta.url), 'utf8'),
);

// key → [name en-US, name pt-BR, description en-US, description pt-BR, cost]
const PART_TEXT = {
  // basics
  'top.tee': [
    'Classic Tee',
    'Camiseta Clássica',
    'A comfy tee for any coding day.',
    'Uma camiseta confortável para qualquer dia de código.',
    60,
  ],
  'top.hoodie': [
    'Cozy Hoodie',
    'Moletom Aconchegante',
    'Warm enough for late-night debugging.',
    'Quentinho para depurar de madrugada.',
    100,
  ],
  'hat.cap': [
    'Snap Cap',
    'Boné Casual',
    'A cap worn with the brim just right.',
    'Um boné com a aba do jeito certo.',
    80,
  ],
  'hat.beanie': [
    'Cozy Beanie',
    'Gorro Fofinho',
    'Keeps your thoughts toasty.',
    'Mantém as ideias quentinhas.',
    80,
  ],
  'glasses.round': [
    'Round Glasses',
    'Óculos Redondos',
    'Classic round frames for a sharp look.',
    'Armação redonda clássica para um visual esperto.',
    90,
  ],
  'held.mug': [
    'Coffee Mug',
    'Caneca de Café',
    'Fuel for one more commit.',
    'Combustível para mais um commit.',
    70,
  ],
  'back.backpack': [
    'Study Backpack',
    'Mochila de Estudos',
    'Room for books, snacks and big ideas.',
    'Cabe livro, lanche e muitas ideias.',
    120,
  ],
  'background.sky': [
    'Blue Sky',
    'Céu Azul',
    'A bright sky with room to grow.',
    'Um céu azul com espaço para crescer.',
    60,
  ],
  // medieval
  'hat.wizard': [
    'Wizard Hat',
    'Chapéu de Mago',
    'Pointy, starry and full of spells.',
    'Pontudo, estrelado e cheio de feitiços.',
    300,
  ],
  'top.wizard-robe': [
    'Wizard Robe',
    'Manto de Mago',
    'A flowing robe for casting clean code.',
    'Um manto esvoaçante para conjurar código limpo.',
    350,
  ],
  'held.staff': [
    'Magic Staff',
    'Cajado Mágico',
    'Tap it twice and the bugs vanish.',
    'Dois toques e os bugs somem.',
    300,
  ],
  'back.cape': [
    'Hero Cape',
    'Capa de Herói',
    'Billows nicely when you ship a feature.',
    'Balança bonito quando você entrega uma feature.',
    250,
  ],
  'hat.crown': [
    'Golden Crown',
    'Coroa Dourada',
    'For the ruler of the realm.',
    'Para quem governa o reino.',
    700,
  ],
  'top.armor': [
    'Knight Armor',
    'Armadura de Cavaleiro',
    'Shiny plates that shrug off bad merges.',
    'Placas brilhantes que aguentam qualquer merge ruim.',
    700,
  ],
  'held.sword': [
    'Knight Sword',
    'Espada de Cavaleiro',
    'Slays dragons and stubborn bugs.',
    'Enfrenta dragões e bugs teimosos.',
    400,
  ],
  'background.castle': [
    'Castle Hall',
    'Salão do Castelo',
    'Torches, banners and stone walls.',
    'Tochas, estandartes e paredes de pedra.',
    400,
  ],
  // futuristic
  'glasses.visor': [
    'Cyber Visor',
    'Viseira Cibernética',
    'A glowing visor that sees the future.',
    'Uma viseira brilhante que enxerga o futuro.',
    300,
  ],
  'top.neon-suit': [
    'Neon Suit',
    'Traje Neon',
    'Glow-in-the-dark stripes from tomorrow.',
    'Listras brilhantes direto do amanhã.',
    300,
  ],
  'hair.neon': [
    'Neon Hair',
    'Cabelo Neon',
    'Hair that lights up the whole room.',
    'Um cabelo que ilumina a sala toda.',
    800,
  ],
  'back.jetpack': [
    'Jetpack',
    'Jetpack',
    'Blast off to the next lesson.',
    'Decole rumo à próxima lição.',
    800,
  ],
  'held.holo-tablet': [
    'Holo Tablet',
    'Tablet Holográfico',
    'A floating screen full of data.',
    'Uma tela flutuante cheia de dados.',
    300,
  ],
  'hat.antenna-band': [
    'Antenna Band',
    'Tiara de Antenas',
    'Picks up great ideas from space.',
    'Capta ótimas ideias do espaço.',
    300,
  ],
  'accessory.core-light': [
    'Core Light',
    'Luz do Núcleo',
    'A tiny power core glowing on your chest.',
    'Um pequeno núcleo de energia brilhando no peito.',
    300,
  ],
  'background.night-city': [
    'Night City',
    'Cidade à Noite',
    'Skyscrapers and neon after dark.',
    'Arranha-céus e neon depois do pôr do sol.',
    300,
  ],
  // gamer
  'hat.headset': [
    'Gamer Headset',
    'Headset Gamer',
    'Crystal-clear voice chat, every round.',
    'Voz cristalina em todas as partidas.',
    300,
  ],
  'held.bytebox-controller': [
    'ByteBox Controller',
    'Controle ByteBox',
    'The pad of a console that never existed.',
    'O controle de um console que nunca existiu.',
    300,
  ],
  'top.gamer-hoodie': [
    'Gamer Hoodie',
    'Moletom Gamer',
    'Made for marathon sessions.',
    'Feito para maratonas de jogo.',
    300,
  ],
  'glasses.pixel-shades': [
    'Pixel Shades',
    'Óculos Pixelados',
    'Deal with it, one square at a time.',
    'Fique estiloso, um quadradinho por vez.',
    300,
  ],
  'accessory.pixel-medal': [
    'Pixel Medal',
    'Medalha Pixelada',
    'Proof you beat the final level.',
    'A prova de que você zerou o jogo.',
    300,
  ],
  'hair.dyed-mint': [
    'Mint Hair',
    'Cabelo Menta',
    'Fresh mint hair for a fresh start.',
    'Cabelo verde-menta para um recomeço fresco.',
    300,
  ],
  'back.pixel-wings': [
    'Pixel Wings',
    'Asas Pixeladas',
    'Wings made of glowing 8-bit blocks.',
    'Asas feitas de blocos brilhantes de 8 bits.',
    1500,
  ],
  'background.arcade': [
    'Arcade Room',
    'Sala de Fliperama',
    'Blinking cabinets and a high-score glow.',
    'Máquinas piscando e o brilho do recorde.',
    300,
  ],
  // music
  'hat.headphones': [
    'Big Headphones',
    'Fones Grandões',
    'Your favorite playlist, always on.',
    'Sua playlist favorita, sempre ligada.',
    300,
  ],
  'held.guitar': [
    'Electric Guitar',
    'Guitarra Elétrica',
    'Strum a riff between lessons.',
    'Toque um riff entre as lições.',
    750,
  ],
  'top.band-tee': [
    'Band Tee',
    'Camiseta de Banda',
    'Merch from a band you just invented.',
    'Camiseta de uma banda que você acabou de inventar.',
    300,
  ],
  'back.guitar-case': [
    'Guitar Case',
    'Case de Guitarra',
    'Carry your gear to the next gig.',
    'Leve seu equipamento para o próximo show.',
    300,
  ],
  'held.mic': [
    'Stage Mic',
    'Microfone de Palco',
    'Sing it loud and proud.',
    'Cante bem alto e com orgulho.',
    300,
  ],
  'glasses.star-shades': [
    'Star Shades',
    'Óculos Estrelados',
    'Star-shaped lenses for a rock star.',
    'Lentes em formato de estrela para uma estrela do rock.',
    300,
  ],
  'accessory.note-necklace': [
    'Note Necklace',
    'Colar de Nota Musical',
    'A tiny music note that keeps the beat.',
    'Uma notinha musical que marca o ritmo.',
    300,
  ],
  'background.stage': [
    'Concert Stage',
    'Palco de Show',
    'Spotlights and a roaring crowd.',
    'Holofotes e uma plateia animada.',
    300,
  ],
  // world — one thing each country is proud of
  'held.football': [
    'Football',
    'Bola de Futebol',
    "A football for Brazil's jogo bonito.",
    'Uma bola para o jogo bonito do Brasil.',
    350,
  ],
  'hat.marigold-crown': [
    'Marigold Crown',
    'Coroa de Cempasúchil',
    "Marigolds celebrating Mexico's Day of the Dead.",
    'Flores de cempasúchil celebrando o Dia dos Mortos do México.',
    350,
  ],
  'accessory.maneki-charm': [
    'Maneki Charm',
    'Amuleto Maneki',
    "A lucky cat charm celebrating Japan's good-luck tradition.",
    'Um gatinho da sorte celebrando a tradição de boa sorte do Japão.',
    350,
  ],
  'hat.olive-wreath': [
    'Olive Wreath',
    'Coroa de Oliveira',
    "A laurel of olive leaves celebrating Greece's Olympic roots.",
    'Uma coroa de folhas de oliveira celebrando as raízes olímpicas da Grécia.',
    350,
  ],
  'held.red-lantern': [
    'Red Lantern',
    'Lanterna Vermelha',
    "A glowing lantern celebrating China's festivals of light.",
    'Uma lanterna brilhante celebrando os festivais de luz da China.',
    350,
  ],
  'held.coffee-cup': [
    'Coffee Cup',
    'Xícara de Café',
    "A fresh cup celebrating Costa Rica's coffee.",
    'Uma xícara fresquinha celebrando o café da Costa Rica.',
    350,
  ],
  'accessory.azulejo-pin': [
    'Azulejo Pin',
    'Broche de Azulejo',
    "A blue tile pin celebrating Portugal's azulejos.",
    'Um broche de azulejo azul celebrando os azulejos de Portugal.',
    350,
  ],
  'hat.baseball-cap': [
    'Baseball Cap',
    'Boné de Beisebol',
    "A ball cap celebrating the USA's favorite pastime.",
    'Um boné celebrando o passatempo favorito dos EUA.',
    350,
  ],
};

const RARE = new Set([
  'hat.crown',
  'top.armor',
  'back.jetpack',
  'hair.neon',
  'held.guitar',
]);
const EPIC = new Set(['back.pixel-wings']);
const PREMIUM = new Set([
  'hat.crown',
  'top.armor',
  'back.jetpack',
  'back.pixel-wings',
  'held.guitar',
  'top.neon-suit',
  'glasses.visor',
  'background.stage',
  'background.castle',
  'background.night-city',
]);

function partItems() {
  const keys = Object.keys(PART_KEYS).sort();
  const textKeys = Object.keys(PART_TEXT).sort();
  if (JSON.stringify(keys) !== JSON.stringify(textKeys))
    throw new Error('PART_TEXT keys differ from avatar-part-keys.json');
  return keys.map((key) => {
    const { slot, collection } = PART_KEYS[key];
    const [name, namePt, description, descriptionPt, costCoins] =
      PART_TEXT[key];
    const rarity = EPIC.has(key)
      ? 'EPIC'
      : RARE.has(key)
        ? 'RARE'
        : collection === 'basics'
          ? 'COMMON'
          : 'UNCOMMON';
    return {
      body: {
        slug: key.replace('.', '-'),
        name,
        description,
        slot,
        categorySlug: collection,
        rarity,
        costCoins,
        spriteAssetId: `part:${key}`,
        requiredLevel: EPIC.has(key) ? 8 : collection === 'basics' ? 1 : 3,
        isPremiumOnly: PREMIUM.has(key),
        isLimitedDrop: false,
      },
      namePt,
      descriptionPt,
    };
  });
}

function legacyBody([
  slug,
  name,
  slot,
  category,
  rarity,
  cost,
  emoji,
  opts = {},
]) {
  return {
    slug,
    name,
    slot,
    categorySlug: category,
    rarity,
    costCoins: cost,
    spriteAssetId: emoji ? `emoji:${emoji}` : `color:${opts.color}`,
    requiredLevel: opts.requiredLevel ?? 1,
    isPremiumOnly: !!opts.isPremiumOnly,
    isLimitedDrop: !!opts.limited,
    ...(opts.limited
      ? {
          dropStartsAt: '2026-01-01T00:00:00Z',
          dropEndsAt: '2027-01-01T00:00:00Z',
        }
      : {}),
  };
}

async function main() {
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

  const parts = partItems();
  const petAccessories = petAccessoryItems();
  const all = [
    ...LEGACY_ITEMS.map((i) => ({ body: legacyBody(i) })),
    ...parts,
    ...petAccessories,
  ];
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
    `\nItems: ${created} created, ${skipped} skipped (existing/err). Total catalog: ${all.length} (${parts.length} avatar parts, ${petAccessories.length} pet accessories).`,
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
  for (const { body, namePt, descriptionPt } of [...parts, ...petAccessories]) {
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
