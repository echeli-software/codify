#!/usr/bin/env node
// Usage: node tools/scripts/build-sfx.mjs [cacheDir]   (needs ffmpeg, or FFMPEG=<path>)
// Mixes the Codify sound kit (score: sfx/cues.mjs) from CC0 recordings of
// real instruments (sfx/instruments.mjs) into
// apps/student/public/assets/sfx/*.mp3. The recordings are downloaded once
// into the cache, which git ignores. A cue with several takes becomes
// <cue>.mp3, <cue>-2.mp3, …; keep the counts in step with SOUND_TAKES in
// libs/gamification-engine/src/lib/sound.service.ts (its spec checks the files).
// `notify` is also written, louder, into the native projects as the push
// sound (docs/17 §Push sound).
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CUES } from './sfx/cues.mjs';
import {
  RATE,
  fetchRecordings,
  finish,
  loudness,
  openSampler,
  pcm,
  peak,
  room,
} from './sfx/sampler.mjs';

const MAX_BYTES = 45 * 1024;
const MAX_SECONDS = 2.2;
const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, '../../apps/student/public/assets/sfx');
const cache = resolve(
  process.argv[2] ?? join(here, '../../node_modules/.cache/codify-sfx'),
);
const student = resolve(here, '../../apps/student');
/** The push sound: Android reads res/raw, iOS the app bundle (no mp3). */
const PUSH_LEVEL = -13;
const PUSH_FILES = [
  'android/app/src/main/res/raw/codify_notification.wav',
  'ios/App/App/codify_notification.wav',
];
const ffmpeg = process.env.FFMPEG ?? 'ffmpeg';

await fetchRecordings(cache);
const mix = openSampler(cache, ffmpeg);
mkdirSync(outDir, { recursive: true });
for (const f of readdirSync(outDir))
  if (f.endsWith('.mp3')) rmSync(join(outDir, f));

function writePushSound(sound) {
  for (const file of PUSH_FILES) {
    const out = join(student, file);
    mkdirSync(dirname(out), { recursive: true });
    execFileSync(
      ffmpeg,
      // prettier-ignore
      ['-y', '-v', 'error', '-f', 'f32le', '-ar', `${RATE}`, '-ac', '2',
        '-i', 'pipe:0', '-map_metadata', '-1', '-fflags', '+bitexact',
        '-ac', '1', '-c:a', 'pcm_s16le', out],
      { input: pcm(sound), stdio: ['pipe', 'inherit', 'inherit'] },
    );
    console.log(`${file}  ${statSync(out).size} bytes`);
  }
}

const failures = [];
let total = 0;
let seed = 1;
for (const [name, takes] of Object.entries(CUES)) {
  takes.forEach((take, i) => {
    const file = `${name}${i ? `-${i + 1}` : ''}.mp3`;
    const out = join(outDir, file);
    const { out: dry, play } = mix(take.length, seed++);
    take.score(play);
    const wet = room(dry, take.wet);
    const done = finish(wet, take.level);
    if (name === 'notify') writePushSound(finish(wet, PUSH_LEVEL));
    execFileSync(
      ffmpeg,
      [
        '-y',
        '-v',
        'error',
        '-f',
        'f32le',
        '-ar',
        `${RATE}`,
        '-ac',
        '2',
        '-i',
        'pipe:0',
        '-map_metadata',
        '-1',
        '-c:a',
        'libmp3lame',
        '-q:a',
        '5',
        out,
      ],
      { input: pcm(done), stdio: ['pipe', 'inherit', 'inherit'] },
    );
    const { size } = statSync(out);
    const length = done.l.length / RATE;
    total += size;
    console.log(
      `${file.padEnd(20)} ${length.toFixed(2)} s  ${loudness(done).toFixed(1)} dB  peak ${peak(done).toFixed(1)}  ${size} bytes`,
    );
    if (size >= MAX_BYTES)
      failures.push(`${file} is ${size} bytes (limit ${MAX_BYTES})`);
    if (length > MAX_SECONDS)
      failures.push(
        `${file} lasts ${length.toFixed(2)} s (limit ${MAX_SECONDS})`,
      );
  });
}
console.log(`total ${total} bytes`);
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
