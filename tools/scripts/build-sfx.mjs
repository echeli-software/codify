#!/usr/bin/env node
// Usage: node tools/scripts/build-sfx.mjs <packsRoot>
// Builds the CC0 sound kit (Kenney packs) into apps/student/public/assets/sfx/*.mp3.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAX_BYTES = 30 * 1024;
const MAX_SECONDS = 1.2;
const here = dirname(fileURLToPath(import.meta.url));
const packsRoot = process.argv[2];
if (!packsRoot) {
  console.error('usage: build-sfx.mjs <packsRoot>');
  process.exit(1);
}
const outDir = resolve(here, '../../apps/student/public/assets/sfx');
mkdirSync(outDir, { recursive: true });
const map = JSON.parse(readFileSync(join(here, 'sfx-map.json'), 'utf8'));
const ffmpeg = process.env.FFMPEG ?? 'ffmpeg';

// Trim leading/trailing silence, 10 ms fade in/out (the out-fade is a fade-in
// on the reversed stream, so no duration lookup is needed), normalise loudness.
const filter = (gainDb) =>
  [
    'silenceremove=1:0:-50dB',
    'afade=t=in:d=0.01',
    'areverse',
    'silenceremove=1:0:-50dB',
    'afade=t=in:d=0.01',
    'areverse',
    'loudnorm=I=-16:TP=-1.5',
    `volume=${gainDb}dB`,
  ].join(',');

const failures = [];
let total = 0;
for (const [cue, { src, gainDb }] of Object.entries(map)) {
  const out = join(outDir, `${cue}.mp3`);
  execFileSync(
    ffmpeg,
    ['-y', '-v', 'error', '-i', join(packsRoot, src), '-t', String(MAX_SECONDS), '-af', filter(gainDb), '-ac', '1', '-b:a', '96k', out],
    { stdio: 'inherit' },
  );
  const size = statSync(out).size;
  total += size;
  console.log(`${cue}.mp3 ${size} bytes`);
  if (size >= MAX_BYTES) failures.push(`${cue}.mp3 is ${size} bytes (limit ${MAX_BYTES})`);
}
console.log(`total ${total} bytes`);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
