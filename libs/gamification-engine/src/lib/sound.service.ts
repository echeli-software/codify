import {
  DOCUMENT,
  Injectable,
  InjectionToken,
  computed,
  inject,
  type Signal,
} from '@angular/core';
import { MotionAndSoundService } from './motion-and-sound.service.js';
import type { RewardKind } from './types.js';

/**
 * How many takes of each cue exist (`<cue>.mp3`, `<cue>-2.mp3`, …). A cue
 * never plays the same take twice in a row. Rendered by
 * `tools/scripts/build-sfx.mjs`; keep the counts in step with it.
 */
const CORE_TAKES = {
  tap: 3,
  toggle: 1,
  sheetOpen: 1,
  correct: 1,
  wrong: 3,
  combo: 1,
  coin: 3,
  success: 1,
  reward: 3,
  quest: 1,
  grow: 1,
  streak: 1,
  badge: 1,
  chest: 1,
  levelUp: 1,
  league: 1,
  notify: 1,
} as const;

/** One voice per pet species (docs/08), plus one for the monsters. */
const PET_VOICE_TAKES = {
  'pet-capivara': 2,
  'pet-gato': 2,
  'pet-pato': 2,
  'pet-sapo': 2,
  'pet-coruja': 2,
  'pet-morcego': 2,
  'pet-polvo': 2,
  'pet-robo': 2,
  'pet-dragao': 2,
  'pet-axolote': 2,
  'pet-monstro': 2,
} as const;

export type PetVoiceCue = keyof typeof PET_VOICE_TAKES;
type CoreCue = keyof typeof CORE_TAKES;
/** Every cue the app can play (recorded sample, with a synth fallback). */
export type SoundCue = CoreCue | PetVoiceCue;

export const SOUND_TAKES: Readonly<Record<SoundCue, number>> = {
  ...CORE_TAKES,
  ...PET_VOICE_TAKES,
};
/** The cues loaded up front. */
export const SOUND_CUE_NAMES = Object.keys(CORE_TAKES) as readonly CoreCue[];
/** Loaded the first time a pet speaks: a learner rarely needs all of them. */
export const PET_VOICE_CUES = Object.keys(
  PET_VOICE_TAKES,
) as readonly PetVoiceCue[];

/** File names (without extension) of a cue's takes. */
export function cueFiles(cue: SoundCue): string[] {
  return Array.from({ length: SOUND_TAKES[cue] }, (_, i) =>
    i === 0 ? cue : `${cue}-${i + 1}`,
  );
}

/** The voice of a pet; monsters and species without one share the monster's. */
export function petVoiceCue(art: {
  kind: string;
  species?: string;
}): PetVoiceCue {
  const cue = `pet-${art.species ?? art.kind}`;
  return Object.hasOwn(PET_VOICE_TAKES, cue)
    ? (cue as PetVoiceCue)
    : 'pet-monstro';
}

/** Younger pets sound smaller. */
export const PET_STAGE_RATE: Readonly<Record<string, number>> = {
  baby: 1.26,
  teen: 1.12,
  adult: 1,
};

/**
 * Base URL of the recorded cues (`<base><file>.mp3`). Absent → no samples
 * are fetched and only the synth plays.
 */
export const SFX_BASE_URL = new InjectionToken<string>('SFX_BASE_URL');

export interface SoundNote {
  /** Frequency in Hz. */
  freq: number;
  /** Start offset from the cue start, seconds. */
  at: number;
  /** Note length, seconds. */
  dur: number;
  type?: OscillatorType;
  /** Peak gain (0–1); kept low — "-8 LUFS-ish max". */
  gain?: number;
}

export type SynthCue =
  | 'tick'
  | 'correct'
  | 'wrong'
  | 'sparkle'
  | 'reward'
  | 'fanfare'
  | 'chirp';

/**
 * Synthesized stand-ins for when a sample is missing: a handful of
 * oscillator notes in the kit's key (C major pentatonic).
 */
export const SOUND_CUES: Readonly<Record<SynthCue, readonly SoundNote[]>> = {
  tick: [{ freq: 587.33, at: 0, dur: 0.05, gain: 0.08 }],
  correct: [
    { freq: 523.25, at: 0, dur: 0.12, gain: 0.18 },
    { freq: 783.99, at: 0.09, dur: 0.18, gain: 0.18 },
  ],
  wrong: [
    { freq: 392, at: 0, dur: 0.1, gain: 0.12 },
    { freq: 293.66, at: 0.1, dur: 0.15, gain: 0.12 },
  ],
  sparkle: [
    { freq: 1046.5, at: 0, dur: 0.16, gain: 0.1 },
    { freq: 1318.5, at: 0.07, dur: 0.22, gain: 0.1 },
  ],
  reward: [
    { freq: 523.25, at: 0, dur: 0.14, type: 'triangle' },
    { freq: 659.25, at: 0.1, dur: 0.14, type: 'triangle' },
    { freq: 783.99, at: 0.2, dur: 0.14, type: 'triangle' },
    { freq: 1046.5, at: 0.3, dur: 0.24, type: 'triangle' },
  ],
  fanfare: [
    { freq: 392, at: 0, dur: 0.14, type: 'triangle' },
    { freq: 523.25, at: 0.14, dur: 0.14, type: 'triangle' },
    { freq: 659.25, at: 0.28, dur: 0.5, type: 'triangle' },
    { freq: 1046.5, at: 0.28, dur: 0.6, type: 'triangle' },
  ],
  chirp: [
    { freq: 783.99, at: 0, dur: 0.09, gain: 0.12 },
    { freq: 1046.5, at: 0.11, dur: 0.12, gain: 0.12 },
  ],
};

export const CUE_FOR_KIND: Readonly<Record<RewardKind, SoundCue>> = {
  lessonComplete: 'reward',
  quizPass: 'reward',
  exercisePass: 'reward',
  aiPromptComplete: 'reward',
  scenarioComplete: 'reward',
  // The review page plays it with the result; the reward run stays silent.
  review: 'correct',
  dailyQuestComplete: 'quest',
  streakMilestone: 'streak',
  levelUp: 'levelUp',
  badgeUnlock: 'badge',
  leaguePromotion: 'league',
  mysteryChestOpen: 'chest',
  promoCode: 'coin',
};

/** Synth used when a cue's sample is missing (pet voices: `chirp`). */
export const SYNTH_FALLBACK: Readonly<Record<CoreCue, SynthCue>> = {
  tap: 'tick',
  toggle: 'tick',
  sheetOpen: 'tick',
  correct: 'correct',
  wrong: 'wrong',
  combo: 'sparkle',
  coin: 'sparkle',
  success: 'reward',
  reward: 'reward',
  quest: 'reward',
  grow: 'sparkle',
  streak: 'reward',
  badge: 'sparkle',
  chest: 'reward',
  levelUp: 'fanfare',
  league: 'fanfare',
  notify: 'chirp',
};

/**
 * Only one celebration sounds at a time: a new one fades out the one still
 * ringing (lesson phrase → level-up overlay → badge overlay).
 */
const CELEBRATIONS: ReadonlySet<SoundCue> = new Set<SoundCue>([
  'success',
  'reward',
  'quest',
  'streak',
  'badge',
  'chest',
  'levelUp',
  'league',
]);

/** Cues that follow another one played at the same moment. */
const DELAY_MS: Readonly<Partial<Record<SoundCue, number>>> = {
  combo: 180, // after the two notes of `correct`
  grow: 1000, // after the lesson phrase
};

/** Scale steps `correct` climbs (semitones, major pentatonic). */
const CLIMB = [0, 2, 4, 7, 9, 12] as const;
/** A pause this long starts the climb over. */
const CLIMB_RESET_MS = 3 * 60_000;

/** Small cues repeated within this window get softer, down to the floor. */
const SOFTEN_WINDOW_MS = 4000;
const SOFTEN_STEP = 0.75;
const SOFTEN_FLOOR = 0.4;

const THROTTLE_MS = 60;
/** A pet finishes its word before it speaks again. */
const PET_THROTTLE_MS = 500;
/** A sample that took longer than this to load is too late to play. */
const LATE_MS = 600;
const DEFAULT_VOLUME = 0.6;

export interface PlayCueOptions {
  /** Start this much later. Default: the cue's own delay, usually 0. */
  delayMs?: number;
  /** Playback rate; above 1 is higher and shorter. */
  rate?: number;
}

interface Shot {
  cue: SoundCue;
  gain: number;
  rate: number;
  /** Seconds from now. */
  delay: number;
}

/** Total length of a synth cue in seconds. */
export function cueDuration(cue: SynthCue): number {
  return Math.max(...SOUND_CUES[cue].map((n) => n.at + n.dur));
}

/**
 * Plays short SFX. The kit's samples are preloaded after the first
 * pointerdown (pet voices on first use); a cue whose sample cannot be
 * loaded falls back to a WebAudio synth. Everything goes through one master
 * gain (default 0.6) and a limiter.
 *
 * What keeps it from getting annoying (docs/10 §4): takes never repeat
 * back to back, small cues soften when repeated, `correct` climbs the scale
 * with each right answer in a row, one celebration sounds at a time, and
 * nothing plays while the app is in the background.
 *
 * Honors the user's sound toggle (`soundEnabled` / `setSoundEnabled`,
 * persisted through `MotionAndSoundService`) — a muted user gets full
 * silence and no AudioContext is ever created.
 */
@Injectable({ providedIn: 'root' })
export class SoundService {
  private readonly prefs = inject(MotionAndSoundService);
  private readonly baseUrl = inject(SFX_BASE_URL, { optional: true });
  private readonly document = inject(DOCUMENT);
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly loading = new Map<string, Promise<AudioBuffer | null>>();
  private readonly lastPlayed = new Map<SoundCue, number>();
  private readonly lastTake = new Map<SoundCue, number>();
  private readonly repeats = new Map<SoundCue, number>();
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private volume = DEFAULT_VOLUME;
  private preloading: Promise<void> | null = null;
  /** Gain of the celebration still ringing. */
  private celebration: GainNode | null = null;
  private climb = -1;

  /** False when the user muted SFX ("reduced sound"). */
  readonly soundEnabled: Signal<boolean> = computed(
    () => !this.prefs.soundMuted(),
  );

  constructor() {
    if (this.baseUrl) {
      this.document.addEventListener('pointerdown', () => void this.preload(), {
        once: true,
      });
    }
  }

  /** Persisted on/off toggle for SFX (haptics are unaffected). */
  setSoundEnabled(enabled: boolean): void {
    this.prefs.setSoundPref(enabled ? 'on' : 'off');
  }

  /** Master volume, clamped to 0..1. */
  setVolume(v: number): void {
    this.volume = Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0));
    if (this.master) this.master.gain.value = this.volume;
  }

  /** Fetch + decode every core cue once. */
  preload(): Promise<void> {
    if (this.preloading) return this.preloading;
    if (!this.soundEnabled()) return Promise.resolve();
    const ctx = this.getContext();
    if (!ctx || !this.baseUrl) return Promise.resolve();
    this.preloading = Promise.all(
      SOUND_CUE_NAMES.flatMap(cueFiles).map((file) => this.load(ctx, file)),
    ).then(() => undefined);
    return this.preloading;
  }

  /** Play the cue mapped to a reward kind. */
  async play(kind: RewardKind): Promise<void> {
    this.playCue(CUE_FOR_KIND[kind]);
  }

  /** Play a cue: its sample, or the synth stand-in when there is none. */
  playCue(cue: SoundCue, options: PlayCueOptions = {}): void {
    if (!this.soundEnabled() || this.document.hidden) return;
    const now = Date.now();
    const since = now - (this.lastPlayed.get(cue) ?? -Infinity);
    if (since < (isPetVoice(cue) ? PET_THROTTLE_MS : THROTTLE_MS)) return;
    const ctx = this.getContext();
    if (!ctx) return;
    this.lastPlayed.set(cue, now);
    if (this.baseUrl && !this.preloading) void this.preload();

    const shot: Shot = {
      cue,
      gain: this.softening(cue, since),
      rate: (options.rate ?? 1) * this.climbRate(cue, since),
      delay: (options.delayMs ?? DELAY_MS[cue] ?? 0) / 1000,
    };
    try {
      if (ctx.state !== 'running') void ctx.resume().catch(() => undefined);
      if (!this.baseUrl) {
        this.startSynth(ctx, shot);
        return;
      }
      const file = this.nextTake(cue);
      const buffer = this.buffers.get(file);
      if (buffer) {
        this.startSample(ctx, shot, buffer);
        return;
      }
      void this.load(ctx, file).then((loaded) => {
        if (Date.now() - now > LATE_MS || !this.soundEnabled()) return;
        if (loaded) this.startSample(ctx, shot, loaded);
        else this.startSynth(ctx, shot);
      });
    } catch {
      /* SFX failure shouldn't bubble up to the user */
    }
  }

  /** One request per file; a failed one is tried again next time. */
  private load(ctx: AudioContext, file: string): Promise<AudioBuffer | null> {
    const pending = this.loading.get(file);
    if (pending) return pending;
    const request = (async () => {
      try {
        const res = await fetch(`${this.baseUrl}${file}.mp3`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
        this.buffers.set(file, buffer);
        return buffer;
      } catch {
        this.loading.delete(file);
        return null;
      }
    })();
    this.loading.set(file, request);
    return request;
  }

  /** A random take, never the one that played last. */
  private nextTake(cue: SoundCue): string {
    const files = cueFiles(cue);
    const last = this.lastTake.get(cue);
    let take = 0;
    if (files.length > 1) {
      const others = files.map((_, i) => i).filter((i) => i !== last);
      take = others[Math.floor(Math.random() * others.length)] ?? 0;
    }
    this.lastTake.set(cue, take);
    return files[take] ?? cue;
  }

  /** Quieter each time a small cue comes back within a few seconds. */
  private softening(cue: SoundCue, since: number): number {
    if (CELEBRATIONS.has(cue) || cue === 'correct' || cue === 'wrong') return 1;
    const n = since < SOFTEN_WINDOW_MS ? (this.repeats.get(cue) ?? 0) + 1 : 0;
    this.repeats.set(cue, n);
    return Math.max(SOFTEN_FLOOR, SOFTEN_STEP ** n);
  }

  /** `correct` rises a scale step per right answer; `combo` follows it. */
  private climbRate(cue: SoundCue, since: number): number {
    if (cue === 'wrong' || CELEBRATIONS.has(cue)) this.climb = -1;
    if (cue === 'correct') {
      if (since > CLIMB_RESET_MS) this.climb = -1;
      this.climb = Math.min(this.climb + 1, CLIMB.length - 1);
    } else if (cue !== 'combo') return 1;
    return 2 ** ((CLIMB[Math.max(0, this.climb)] ?? 0) / 12);
  }

  private startSample(ctx: AudioContext, shot: Shot, buffer: AudioBuffer) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = shot.rate;
    const at = ctx.currentTime + shot.delay;
    source.connect(this.shotGain(ctx, shot, at));
    source.start(at);
  }

  private startSynth(ctx: AudioContext, shot: Shot): void {
    const t0 = ctx.currentTime + 0.01 + shot.delay;
    const out = this.shotGain(ctx, shot, t0);
    const synth = isPetVoice(shot.cue) ? 'chirp' : SYNTH_FALLBACK[shot.cue];
    for (const note of SOUND_CUES[synth]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = note.type ?? 'sine';
      osc.frequency.setValueAtTime(note.freq * shot.rate, t0 + note.at);
      const peak = note.gain ?? 0.2;
      gain.gain.setValueAtTime(0.0001, t0 + note.at);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + note.at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + note.at + note.dur);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t0 + note.at);
      osc.stop(t0 + note.at + note.dur + 0.02);
    }
  }

  /** The shot's own gain; a celebration takes over from the previous one. */
  private shotGain(ctx: AudioContext, shot: Shot, at: number): GainNode {
    const out = this.output(ctx);
    const gain = ctx.createGain();
    gain.gain.value = shot.gain;
    gain.connect(out);
    if (CELEBRATIONS.has(shot.cue)) {
      this.celebration?.gain.setTargetAtTime(0, at, 0.05);
      this.celebration = gain;
    }
    return gain;
  }

  private output(ctx: AudioContext): GainNode {
    if (!this.master) {
      this.master = ctx.createGain();
      this.master.gain.value = this.volume;
      // Overlapping cues are caught here instead of clipping.
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -9;
      limiter.knee.value = 6;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.15;
      this.master.connect(limiter);
      limiter.connect(ctx.destination);
    }
    return this.master;
  }

  private getContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;
    const Ctor =
      (window as unknown as { AudioContext?: typeof AudioContext })
        .AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    try {
      mixWithOtherAudio();
      this.ctx = new Ctor();
      return this.ctx;
    } catch {
      return null;
    }
  }
}

function isPetVoice(cue: SoundCue): cue is PetVoiceCue {
  return cue.startsWith('pet-');
}

/** Safari's Audio Session API: never pause the learner's own music. */
function mixWithOtherAudio(): void {
  const session = (
    globalThis.navigator as { audioSession?: { type: string } } | undefined
  )?.audioSession;
  if (session) session.type = 'ambient';
}
