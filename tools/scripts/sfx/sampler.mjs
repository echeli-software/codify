// A small offline sampler: plays the recordings of instruments.mjs into a
// stereo mix, puts them in one room and sets the level. Every random choice
// is seeded, so a rebuild gives the same files.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { INSTRUMENTS, LIBRARIES } from './instruments.mjs';

export const RATE = 44100;
const db = (x) => 20 * Math.log10(Math.max(x, 1e-9));
const fromDb = (x) => 10 ** (x / 20);
const seconds = (s) => Math.round(s * RATE);

/** Seeded random numbers in 0..1 (mulberry32). */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Recordings ───────────────────────────────────────────────────────────

const files = Object.values(INSTRUMENTS).flat();
const cached = (cache, lib, path) => join(cache, lib, path);

/** Download what the cache lacks (about 60 MB the first time). */
export async function fetchRecordings(cache) {
  const missing = files.filter(
    ([lib, p]) => !existsSync(cached(cache, lib, p)),
  );
  if (missing.length) console.log(`downloading ${missing.length} recordings…`);
  const next = async () => {
    for (let f = missing.pop(); f; f = missing.pop()) {
      const [lib, path] = f;
      const url = `https://raw.githubusercontent.com/${LIBRARIES[lib]}/${path.split('/').map(encodeURIComponent).join('/')}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      const out = cached(cache, lib, path);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(`${out}.part`, Buffer.from(await res.arrayBuffer()));
      renameSync(`${out}.part`, out);
    }
  };
  await Promise.all(Array.from({ length: 6 }, next));
}

export function openSampler(cache, ffmpeg) {
  const loaded = new Map();

  /** Decoded, cut to the attack and levelled, so gains compare. */
  function load(lib, path) {
    const file = cached(cache, lib, path);
    const known = loaded.get(file);
    if (known) return known;
    const raw = execFileSync(
      ffmpeg,
      [
        '-v',
        'error',
        '-i',
        file,
        '-t',
        '5',
        '-af',
        'highpass=f=55',
        '-f',
        'f32le',
        '-ac',
        '2',
        '-ar',
        `${RATE}`,
        'pipe:1',
      ],
      { maxBuffer: 1 << 28 },
    );
    const all = new Float32Array(
      raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length),
    );
    let top = 0;
    for (const x of all) top = Math.max(top, Math.abs(x));
    let start = 0;
    while (Math.abs(all[start]) < top * 0.04) start++;
    const from = Math.max(0, (start >> 1) - seconds(0.002));
    const n = (all.length >> 1) - from;
    const l = new Float32Array(n);
    const r = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = all[2 * (from + i)];
      const b = all[2 * (from + i) + 1];
      // Narrow the recorded image; the score places the instrument.
      l[i] = 0.75 * a + 0.25 * b;
      r[i] = 0.25 * a + 0.75 * b;
    }
    const gain = fromDb(-20 - loudness({ l, r }));
    for (let i = 0; i < n; i++) {
      l[i] *= gain;
      r[i] *= gain;
    }
    const sample = { l, r };
    loaded.set(file, sample);
    return sample;
  }

  /** A new mix; `play` adds notes to it. */
  return function mix(length, seed) {
    const out = {
      l: new Float64Array(seconds(length)),
      r: new Float64Array(seconds(length)),
    };
    const rnd = random(seed);
    let turn = 0;
    /**
     * `midi`: the note (for unpitched instruments 60 is as recorded).
     * `len` / `release`: seconds held, then the fade's time constant.
     * `bend(t)`: extra semitones at `t` seconds; `skip`: start later in the
     * recording; `loose`: hand-played timing and level.
     */
    function play(name, at, midi = 60, options = {}) {
      const {
        gain = 1,
        len = 2,
        release = 0.08,
        attack = 0,
        pan = 0,
        bend,
        skip = 0,
        loose = 1,
      } = options;
      const set = INSTRUMENTS[name];
      const nearest = Math.min(...set.map((s) => Math.abs(s[2] - midi)));
      const near = set.filter((s) => Math.abs(s[2] - midi) === nearest);
      const [lib, path, root] = near[turn++ % near.length];
      const src = load(lib, path);
      const t0 = seconds(
        Math.max(0, at + (at > 0 ? (rnd() - 0.5) * 0.012 * loose : 0)),
      );
      const level = gain * (1 + (rnd() - 0.5) * 0.16 * loose);
      const gl = level * Math.cos(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
      const gr = level * Math.sin(((pan + 1) * Math.PI) / 4) * Math.SQRT2;
      let pos = seconds(skip);
      for (let i = 0; t0 + i < out.l.length; i++) {
        const t = i / RATE;
        let env = t < len ? 1 : Math.exp(-(t - len) / release);
        if (env < 1e-4) break;
        if (t < attack) env *= Math.sin((t / attack) * (Math.PI / 2)) ** 2;
        if (pos >= src.l.length - 9) break;
        out.l[t0 + i] += gl * env * sampleAt(src.l, pos);
        out.r[t0 + i] += gr * env * sampleAt(src.r, pos);
        pos += 2 ** ((midi - root + (bend ? bend(t) : 0)) / 12);
      }
    }
    return { out, play };
  };
}

/** Windowed-sinc interpolation, 16 taps. */
function sampleAt(buf, pos) {
  const i = Math.floor(pos);
  const f = pos - i;
  if (f === 0) return buf[i];
  let sum = 0;
  const s = Math.sin(Math.PI * f) / Math.PI;
  for (let k = -7; k <= 8; k++) {
    const x = f - k;
    const w = Math.cos((Math.PI * x) / 17) ** 2;
    sum += (buf[i + k] ?? 0) * (k & 1 ? -s : s) * (w / x);
  }
  return sum;
}

// ── Room ─────────────────────────────────────────────────────────────────

function fft(re, im, inverse) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const step = ((inverse ? 2 : -2) * Math.PI) / len;
    for (let k = 0; k < len / 2; k++) {
      const c = Math.cos(step * k);
      const s = Math.sin(step * k);
      for (let i = k; i < n; i += len) {
        const j = i + len / 2;
        const x = re[j] * c - im[j] * s;
        const y = re[j] * s + im[j] * c;
        re[j] = re[i] - x;
        im[j] = im[i] - y;
        re[i] += x;
        im[i] += y;
      }
    }
  }
}

/** Impulse response of a small wooden hall; one per ear. */
function impulse(seed) {
  const rnd = random(seed);
  const ir = new Float64Array(seconds(1.1));
  let low = 0;
  for (let i = seconds(0.011); i < ir.length; i++) {
    const t = i / RATE;
    // Highs die first, as wood and air take them.
    const a = 0.12 + 0.55 * Math.exp(-t / 0.12);
    low += a * (rnd() * 2 - 1 - low);
    ir[i] = low * Math.exp(-t / 0.17) * Math.min(1, (t - 0.011) / 0.012);
  }
  for (let k = 0; k < 7; k++)
    ir[seconds(0.006 + rnd() * 0.034)] +=
      (rnd() < 0.5 ? -1 : 1) * (0.9 - k * 0.09);
  let energy = 0;
  for (const x of ir) energy += x * x;
  return ir.map((x) => x / Math.sqrt(energy));
}
const HALL = { l: impulse(11), r: impulse(23) };

export function room({ l, r }, wet) {
  const one = (dry, ir) => {
    let n = 1;
    while (n < dry.length + ir.length) n <<= 1;
    const [ar, ai, br, bi] = Array.from(
      { length: 4 },
      () => new Float64Array(n),
    );
    ar.set(dry);
    br.set(ir);
    fft(ar, ai);
    fft(br, bi);
    for (let i = 0; i < n; i++) {
      const x = ar[i] * br[i] - ai[i] * bi[i];
      ai[i] = ar[i] * bi[i] + ai[i] * br[i];
      ar[i] = x;
    }
    fft(ar, ai, true);
    return dry.map((x, i) => x + (wet * ar[i]) / n);
  };
  return { l: one(l, HALL.l), r: one(r, HALL.r) };
}

// ── Level ────────────────────────────────────────────────────────────────

/** Loudest 100 ms, weighted roughly like the ear on a phone speaker. */
export function loudness({ l, r }) {
  const k = Math.exp((-2 * Math.PI * 250) / RATE);
  const win = seconds(0.1);
  const power = new Float64Array(l.length);
  let lowL = 0;
  let lowR = 0;
  let sum = 0;
  let best = 0;
  for (let i = 0; i < l.length; i++) {
    lowL = k * lowL + (1 - k) * l[i];
    lowR = k * lowR + (1 - k) * r[i];
    power[i] = ((l[i] - lowL) ** 2 + (r[i] - lowR) ** 2) / 2;
    sum += power[i];
    if (i >= win) sum -= power[i - win];
    best = Math.max(best, sum);
  }
  return db(Math.sqrt(best / win));
}

export function peak({ l, r }) {
  let top = 0;
  for (let i = 0; i < l.length; i++)
    top = Math.max(top, Math.abs(l[i]), Math.abs(r[i]));
  return db(top);
}

/** Trim the tail, fade it out and set the level (peaks stay <= -2 dBFS). */
export function finish(mix, target) {
  const floor = fromDb(peak(mix) - 50);
  let end = mix.l.length;
  while (
    end > 1 &&
    Math.abs(mix.l[end - 1]) < floor &&
    Math.abs(mix.r[end - 1]) < floor
  )
    end--;
  const out = { l: mix.l.slice(0, end), r: mix.r.slice(0, end) };
  const fade = Math.round(end * 0.3);
  const gain = fromDb(Math.min(target - loudness(out), -2 - peak(out)));
  for (const ch of [out.l, out.r])
    for (let i = 0; i < end; i++)
      ch[i] *=
        gain *
        (i < end - fade
          ? 1
          : Math.cos(((i - end + fade) / fade) * (Math.PI / 2)) ** 2);
  return out;
}

/** Interleaved 32-bit float stereo. */
export function pcm({ l, r }) {
  const out = new Float32Array(l.length * 2);
  for (let i = 0; i < l.length; i++) {
    out[2 * i] = l[i];
    out[2 * i + 1] = r[i];
  }
  return Buffer.from(out.buffer);
}
