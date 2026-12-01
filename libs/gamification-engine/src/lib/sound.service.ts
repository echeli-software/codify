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

/** Every cue the app can play (recorded sample, with a synth fallback). */
export type SoundCue =
  | 'tap'
  | 'toggle'
  | 'correct'
  | 'wrong'
  | 'combo'
  | 'coin'
  | 'xp'
  | 'reward'
  | 'levelUp'
  | 'badge'
  | 'streak'
  | 'chest'
  | 'sheetOpen'
  | 'success';

export const SOUND_CUE_NAMES: readonly SoundCue[] = [
  'tap',
  'toggle',
  'correct',
  'wrong',
  'combo',
  'coin',
  'xp',
  'reward',
  'levelUp',
  'badge',
  'streak',
  'chest',
  'sheetOpen',
  'success',
];

/**
 * Base URL of the recorded cues (`<base><cue>.mp3`). Absent → no samples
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
  | 'reward'
  | 'levelUp'
  | 'badge'
  | 'wrong'
  | 'chest'
  | 'correct'
  | 'combo'
  | 'tick';

/**
 * Synthesized cues — no binary assets. Each is a handful of oscillator
 * notes with a fast attack / exponential release envelope.
 */
export const SOUND_CUES: Readonly<Record<SynthCue, readonly SoundNote[]>> = {
  // Rising arpeggio (~0.4s): C5 E5 G5 C6.
  reward: [
    { freq: 523.25, at: 0, dur: 0.12, type: 'triangle' },
    { freq: 659.25, at: 0.08, dur: 0.12, type: 'triangle' },
    { freq: 783.99, at: 0.16, dur: 0.12, type: 'triangle' },
    { freq: 1046.5, at: 0.24, dur: 0.16, type: 'triangle' },
  ],
  // Short fanfare (~1.2s).
  levelUp: [
    { freq: 392.0, at: 0, dur: 0.18, type: 'square', gain: 0.12 },
    { freq: 523.25, at: 0.18, dur: 0.18, type: 'square', gain: 0.12 },
    { freq: 659.25, at: 0.36, dur: 0.18, type: 'square', gain: 0.12 },
    { freq: 783.99, at: 0.54, dur: 0.3, type: 'square', gain: 0.12 },
    { freq: 1046.5, at: 0.84, dur: 0.36, type: 'triangle' },
  ],
  // Distinct chime (~0.6s): two bell-ish partials.
  badge: [
    { freq: 1318.5, at: 0, dur: 0.6, type: 'sine', gain: 0.18 },
    { freq: 1975.5, at: 0.05, dur: 0.5, type: 'sine', gain: 0.08 },
    { freq: 2637.0, at: 0.1, dur: 0.4, type: 'sine', gain: 0.05 },
  ],
  // Two rising sine notes (~0.2s).
  correct: [
    { freq: 659.25, at: 0, dur: 0.1, type: 'sine', gain: 0.18 },
    { freq: 987.77, at: 0.09, dur: 0.12, type: 'sine', gain: 0.18 },
  ],
  // Three-note sparkle (~0.3s).
  combo: [
    { freq: 1046.5, at: 0, dur: 0.1, type: 'triangle', gain: 0.15 },
    { freq: 1318.5, at: 0.07, dur: 0.1, type: 'triangle', gain: 0.15 },
    { freq: 1568.0, at: 0.14, dur: 0.16, type: 'triangle', gain: 0.15 },
  ],
  // 40 ms soft tick (tap / toggle / sheetOpen).
  tick: [{ freq: 880, at: 0, dur: 0.04, type: 'sine', gain: 0.08 }],
  // Soft thud (~0.2s).
  wrong: [{ freq: 110, at: 0, dur: 0.2, type: 'sine', gain: 0.3 }],
  // Pop + sting.
  chest: [
    { freq: 220, at: 0, dur: 0.08, type: 'square', gain: 0.1 },
    { freq: 880, at: 0.1, dur: 0.25, type: 'triangle' },
    { freq: 1320, at: 0.18, dur: 0.3, type: 'triangle' },
  ],
};

export const CUE_FOR_KIND: Readonly<Record<RewardKind, SoundCue>> = {
  lessonComplete: 'reward',
  quizPass: 'reward',
  exercisePass: 'reward',
  aiPromptComplete: 'reward',
  scenarioComplete: 'reward',
  dailyQuestComplete: 'reward',
  streakMilestone: 'streak',
  levelUp: 'levelUp',
  badgeUnlock: 'badge',
  leaguePromotion: 'levelUp',
  mysteryChestOpen: 'chest',
  promoCode: 'reward',
};

/** Synth used when a cue's recorded sample is missing or failed to load. */
export const SYNTH_FALLBACK: Readonly<Record<SoundCue, SynthCue>> = {
  tap: 'tick',
  toggle: 'tick',
  sheetOpen: 'tick',
  correct: 'correct',
  wrong: 'wrong',
  combo: 'combo',
  coin: 'badge',
  xp: 'reward',
  reward: 'reward',
  levelUp: 'levelUp',
  badge: 'badge',
  streak: 'badge',
  chest: 'chest',
  success: 'reward',
};

/** Per-cue gain on top of the loudness baked into the samples. */
const CUE_GAIN: Readonly<Partial<Record<SoundCue, number>>> = {
  tap: 0.5,
  toggle: 0.5,
  sheetOpen: 0.5,
};

const THROTTLE_MS = 60;
const DEFAULT_VOLUME = 0.6;

/** Total length of a synth cue in seconds. */
export function cueDuration(cue: SynthCue): number {
  return Math.max(...SOUND_CUES[cue].map((n) => n.at + n.dur));
}

/**
 * Plays short SFX. Recorded samples (`<SFX_BASE_URL><cue>.mp3`) are
 * preloaded after the first pointerdown; a cue whose sample is missing
 * falls back to a WebAudio synth. Everything goes through one master gain
 * (default 0.6) and the same cue is throttled to 60 ms.
 *
 * Honors the user's sound toggle (`soundEnabled` / `setSoundEnabled`,
 * persisted through `MotionAndSoundService`) — a muted user gets full
 * silence and no AudioContext is ever created.
 */
@Injectable({ providedIn: 'root' })
export class SoundService {
  private readonly prefs = inject(MotionAndSoundService);
  private readonly baseUrl = inject(SFX_BASE_URL, { optional: true });
  private readonly urls = new Map<SoundCue, string>();
  private readonly buffers = new Map<SoundCue, AudioBuffer>();
  private readonly lastPlayed = new Map<SoundCue, number>();
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private volume = DEFAULT_VOLUME;
  private preloading: Promise<void> | null = null;

  /** False when the user muted SFX ("reduced sound"). */
  readonly soundEnabled: Signal<boolean> = computed(
    () => !this.prefs.soundMuted(),
  );

  constructor() {
    if (this.baseUrl) {
      inject(DOCUMENT).addEventListener(
        'pointerdown',
        () => void this.preload(),
        {
          once: true,
        },
      );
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

  /** Override the sample URL of a cue (kept for back-compat). */
  registerSample(cue: SoundCue, url: string): void {
    this.urls.set(cue, url);
    this.buffers.delete(cue);
  }

  /** Fetch + decode every cue once. Failed cues fall back to the synth. */
  preload(): Promise<void> {
    if (this.preloading) return this.preloading;
    if (!this.soundEnabled()) return Promise.resolve();
    const ctx = this.getContext();
    if (!ctx) return Promise.resolve();
    this.preloading = Promise.all(
      SOUND_CUE_NAMES.map(async (cue) => {
        const url = this.urlFor(cue);
        if (!url) return;
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          this.buffers.set(
            cue,
            await ctx.decodeAudioData(await res.arrayBuffer()),
          );
        } catch {
          /* synth fallback */
        }
      }),
    ).then(() => undefined);
    return this.preloading;
  }

  /** Play the cue mapped to a reward kind. */
  async play(kind: RewardKind): Promise<void> {
    this.playCue(CUE_FOR_KIND[kind]);
  }

  /** Play a cue: decoded sample if loaded, otherwise its synth fallback. */
  playCue(cue: SoundCue): void {
    if (!this.soundEnabled()) return;
    const now = Date.now();
    const last = this.lastPlayed.get(cue);
    if (last !== undefined && now - last < THROTTLE_MS) return;
    const ctx = this.getContext();
    if (!ctx) return;
    this.lastPlayed.set(cue, now);
    if (this.baseUrl && !this.preloading) void this.preload();
    try {
      if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
      const buffer = this.buffers.get(cue);
      if (buffer) this.startSample(ctx, cue, buffer);
      else this.startSynth(ctx, SYNTH_FALLBACK[cue]);
    } catch {
      /* SFX failure shouldn't bubble up to the user */
    }
  }

  private urlFor(cue: SoundCue): string | null {
    return (
      this.urls.get(cue) ?? (this.baseUrl ? `${this.baseUrl}${cue}.mp3` : null)
    );
  }

  private startSample(ctx: AudioContext, cue: SoundCue, buffer: AudioBuffer) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const out = this.output(ctx);
    const gain = ctx.createGain();
    gain.gain.value = CUE_GAIN[cue] ?? 1;
    source.connect(gain);
    gain.connect(out);
    source.start();
  }

  private startSynth(ctx: AudioContext, cue: SynthCue): void {
    const out = this.output(ctx);
    const t0 = ctx.currentTime + 0.01;
    for (const note of SOUND_CUES[cue]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = note.type ?? 'sine';
      osc.frequency.setValueAtTime(note.freq, t0 + note.at);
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

  private output(ctx: AudioContext): GainNode {
    if (!this.master) {
      this.master = ctx.createGain();
      this.master.gain.value = this.volume;
      this.master.connect(ctx.destination);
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
      this.ctx = new Ctor();
      return this.ctx;
    } catch {
      return null;
    }
  }
}
