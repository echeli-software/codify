import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { TestBed } from '@angular/core/testing';
import { planConfetti, confettiBurst } from './animation/confetti.js';
import { planCoinFly } from './animation/coin-fly.directive.js';
import { HAPTICS_ADAPTER, HapticsService } from './haptics.service.js';
import { MotionAndSoundService } from './motion-and-sound.service.js';
import {
  PET_VOICE_CUES,
  SFX_BASE_URL,
  SOUND_CUE_NAMES,
  SOUND_CUES,
  SoundService,
  cueFiles,
  petVoiceCue,
} from './sound.service.js';
import { QuestService } from './state/quest.service.js';
import { LeagueService, zoneForRank } from './state/league.service.js';
import { OverlayHostService } from './overlay/overlay-host.service.js';

describe('seeded animation plans', () => {
  it('confetti is identical for the same seed and differs across seeds', () => {
    const a = planConfetti({ seed: 7, count: 20 });
    const b = planConfetti({ seed: 7, count: 20 });
    const c = planConfetti({ seed: 8, count: 20 });
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
    expect(a).toHaveLength(20);
  });
  it('coin trail is identical for the same seed', () => {
    expect(planCoinFly(5, { seed: 1 })).toEqual(planCoinFly(5, { seed: 1 }));
    expect(planCoinFly(5, { seed: 1 })).not.toEqual(
      planCoinFly(5, { seed: 2 }),
    );
    expect(planCoinFly(3).map((p) => p.delayMs)).toEqual([0, 40, 80]);
  });
  it('confettiBurst cleans up its particles (no WAAPI in jsdom)', async () => {
    await confettiBurst({ x: 10, y: 10, count: 4, seed: 1 });
    expect(
      document.getElementById('cdf-confetti-layer')?.childElementCount,
    ).toBe(0);
  });
});

describe('SoundService', () => {
  class FakeParam {
    setValueAtTime = jest.fn();
    exponentialRampToValueAtTime = jest.fn();
    setTargetAtTime = jest.fn();
  }
  class FakeCtx {
    static instances = 0;
    currentTime = 0;
    state = 'running';
    destination = {};
    oscillators = 0;
    constructor() {
      FakeCtx.instances++;
    }
    createOscillator() {
      this.oscillators++;
      return {
        type: '',
        frequency: new FakeParam(),
        connect: jest.fn(),
        start: jest.fn(),
        stop: jest.fn(),
      };
    }
    gains: { gain: FakeParam & { value: number }; connect: jest.Mock }[] = [];
    sources: {
      buffer: unknown;
      playbackRate: { value: number };
      connect: jest.Mock;
      start: jest.Mock;
    }[] = [];
    createDynamicsCompressor() {
      const param = () => ({ value: 0 });
      return {
        threshold: param(),
        knee: param(),
        ratio: param(),
        attack: param(),
        release: param(),
        connect: jest.fn(),
      };
    }
    resume = jest.fn(() => Promise.resolve());
    createGain() {
      const g = {
        gain: Object.assign(new FakeParam(), { value: 1 }),
        connect: jest.fn(),
      };
      this.gains.push(g);
      return g;
    }
    createBufferSource() {
      const s = {
        buffer: null as unknown,
        playbackRate: { value: 1 },
        connect: jest.fn(),
        start: jest.fn(),
      };
      this.sources.push(s);
      return s;
    }
    /** The mocked fetch answers with the URL, so a buffer knows its file. */
    decodeAudioData = jest.fn((url: unknown) => Promise.resolve(url));
  }

  beforeEach(() => {
    localStorage.clear();
    FakeCtx.instances = 0;
    (window as unknown as { AudioContext: unknown }).AudioContext = FakeCtx;
    TestBed.configureTestingModule({});
  });
  afterEach(() => {
    delete (window as unknown as { AudioContext?: unknown }).AudioContext;
    TestBed.resetTestingModule();
  });

  it('synthesizes the mapped cue with oscillators (no assets)', async () => {
    const sound = TestBed.inject(SoundService);
    await sound.play('levelUp');
    const ctx = (sound as unknown as { ctx: FakeCtx }).ctx;
    expect(ctx.oscillators).toBe(SOUND_CUES.fanfare.length);
  });

  it('setSoundEnabled(false) silences and persists; no AudioContext is created', async () => {
    const sound = TestBed.inject(SoundService);
    sound.setSoundEnabled(false);
    expect(sound.soundEnabled()).toBe(false);
    expect(localStorage.getItem('codify.sound')).toBe('off');
    await sound.play('lessonComplete');
    sound.playCue('wrong');
    expect(FakeCtx.instances).toBe(0);
    sound.setSoundEnabled(true);
    expect(TestBed.inject(MotionAndSoundService).soundPref()).toBe('on');
  });

  it('mirrors reducedMotion onto <html> as cdf-reduced-motion', () => {
    const motion = TestBed.inject(MotionAndSoundService);
    const root = document.documentElement;
    motion.setMotionPref('off');
    TestBed.flushEffects();
    expect(root.classList.contains('cdf-reduced-motion')).toBe(true);
    motion.setMotionPref('on');
    TestBed.flushEffects();
    expect(root.classList.contains('cdf-reduced-motion')).toBe(false);
  });

  describe('samples', () => {
    const flush = () => new Promise((r) => setTimeout(r, 0));
    let fetchMock: jest.Mock;
    let now: jest.SpyInstance;
    const ctxOf = (s: SoundService) => (s as unknown as { ctx: FakeCtx }).ctx;

    beforeEach(() => {
      fetchMock = jest.fn((url: string) =>
        Promise.resolve({
          ok: true,
          arrayBuffer: () => Promise.resolve(url),
        }),
      );
      (globalThis as unknown as { fetch: unknown }).fetch = fetchMock;
      now = jest.spyOn(Date, 'now').mockReturnValue(1000);
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [{ provide: SFX_BASE_URL, useValue: '/assets/sfx/' }],
      });
    });
    afterEach(() => {
      now.mockRestore();
      delete (globalThis as unknown as { fetch?: unknown }).fetch;
    });

    it('does not create an AudioContext when muted', async () => {
      const sound = TestBed.inject(SoundService);
      sound.setSoundEnabled(false);
      document.dispatchEvent(new Event('pointerdown'));
      await sound.preload();
      sound.playCue('tap');
      expect(FakeCtx.instances).toBe(0);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    const ready = async () => {
      const sound = TestBed.inject(SoundService);
      await sound.preload();
      return sound;
    };
    const played = (s: SoundService) =>
      ctxOf(s).sources.map((x) =>
        String(x.buffer).replace('/assets/sfx/', '').replace('.mp3', ''),
      );
    /** Per-shot gains, without the master (the first gain created). */
    const gains = (s: SoundService) => ctxOf(s).gains.slice(1);
    let clock = 1000;
    const wait = (ms: number) => now.mockReturnValue((clock += ms));
    beforeEach(() => (clock = 1000));

    it('preloads every take of the core cues once, after the first pointerdown', async () => {
      const files = SOUND_CUE_NAMES.flatMap(cueFiles);
      TestBed.inject(SoundService);
      await flush();
      expect(fetchMock).not.toHaveBeenCalled();
      document.dispatchEvent(new Event('pointerdown'));
      await flush();
      expect(fetchMock).toHaveBeenCalledTimes(files.length);
      expect(fetchMock).toHaveBeenCalledWith('/assets/sfx/tap-2.mp3');
      expect(fetchMock).not.toHaveBeenCalledWith('/assets/sfx/pet-gato.mp3');
      document.dispatchEvent(new Event('pointerdown'));
      await ready();
      expect(fetchMock).toHaveBeenCalledTimes(files.length);
    });

    it('goes through one master gain, clamped to 0..1', async () => {
      const sound = await ready();
      sound.playCue('correct');
      const [master, shot] = ctxOf(sound).gains;
      expect(ctxOf(sound).oscillators).toBe(0);
      expect(master.gain.value).toBe(0.6);
      expect(shot.connect).toHaveBeenCalledWith(master);
      sound.setVolume(2);
      expect(master.gain.value).toBe(1);
      sound.setVolume(-1);
      expect(master.gain.value).toBe(0);
    });

    it('throttles the same cue within 60ms but not different cues', async () => {
      const sound = await ready();
      sound.playCue('tap');
      sound.playCue('tap');
      sound.playCue('toggle');
      expect(played(sound)).toHaveLength(2);
      wait(61);
      sound.playCue('tap');
      expect(played(sound)).toHaveLength(3);
    });

    it('never plays the same take twice in a row', async () => {
      const sound = await ready();
      for (let i = 0; i < 30; i++) {
        wait(100);
        sound.playCue('wrong');
      }
      const takes = played(sound);
      expect(takes).toHaveLength(30);
      expect(new Set(takes)).toEqual(new Set(['wrong', 'wrong-2', 'wrong-3']));
      takes.slice(1).forEach((t, i) => expect(t).not.toBe(takes[i]));
    });

    it('softens a small cue that keeps coming back, and recovers after a pause', async () => {
      const sound = await ready();
      for (let i = 0; i < 6; i++) {
        wait(300);
        sound.playCue('tap');
      }
      wait(5000);
      sound.playCue('tap');
      expect(gains(sound).map((g) => g.gain.value)).toEqual([
        1, 0.75, 0.5625, 0.421875, 0.4, 0.4, 1,
      ]);
    });

    it('correct climbs the scale, combo follows it, wrong starts over', async () => {
      const sound = await ready();
      const semitones = () =>
        ctxOf(sound).sources.map((x) =>
          Math.round(12 * Math.log2(x.playbackRate.value)),
        );
      for (let i = 0; i < 7; i++) {
        wait(2000);
        sound.playCue('correct');
      }
      sound.playCue('combo');
      expect(semitones()).toEqual([0, 2, 4, 7, 9, 12, 12, 12]);
      sound.playCue('wrong');
      sound.playCue('correct'); // throttled: same instant as the last one
      wait(2000);
      sound.playCue('correct');
      expect(semitones().slice(8)).toEqual([0, 0]);
      wait(2000);
      sound.playCue('correct');
      wait(4 * 60_000);
      sound.playCue('correct');
      expect(semitones().slice(10)).toEqual([2, 0]);
    });

    it('a new celebration fades out the previous one; small cues do not', async () => {
      const sound = await ready();
      sound.playCue('reward');
      sound.playCue('tap');
      const [reward] = gains(sound);
      expect(reward.gain.setTargetAtTime).not.toHaveBeenCalled();
      sound.playCue('levelUp');
      expect(reward.gain.setTargetAtTime).toHaveBeenCalledWith(0, 0, 0.05);
    });

    it('delays the cues that follow another one', async () => {
      const sound = await ready();
      sound.playCue('grow');
      sound.playCue('pet-gato', { delayMs: 700, rate: 1.26 });
      await flush();
      const [grow, mew] = ctxOf(sound).sources;
      expect(grow.start).toHaveBeenCalledWith(1);
      expect(mew.start).toHaveBeenCalledWith(0.7);
      expect(mew.playbackRate.value).toBe(1.26);
    });

    it('stays silent while the app is in the background', async () => {
      const sound = await ready();
      const hidden = jest.spyOn(document, 'hidden', 'get');
      hidden.mockReturnValue(true);
      sound.playCue('reward');
      hidden.mockRestore();
      expect(played(sound)).toEqual([]);
    });

    it('a first cue waits for its sample, unless that takes too long', async () => {
      const sound = TestBed.inject(SoundService);
      sound.playCue('correct');
      await flush();
      expect(played(sound)).toEqual(['correct']);
      sound.playCue('pet-pato');
      wait(700);
      await flush();
      expect(played(sound)).toEqual(['correct']);
    });

    it('falls back to the synth when a sample fails, and retries next time', async () => {
      const working = fetchMock.getMockImplementation();
      fetchMock.mockImplementation(() => Promise.reject(new Error('net')));
      const sound = await ready();
      sound.playCue('correct');
      await flush();
      expect(played(sound)).toEqual([]);
      expect(ctxOf(sound).oscillators).toBe(SOUND_CUES.correct.length);
      fetchMock.mockImplementation(working);
      wait(2000);
      sound.playCue('correct');
      await flush();
      expect(played(sound)).toEqual(['correct']);
    });

    it('resumes a suspended context before playing a sample', async () => {
      const sound = await ready();
      ctxOf(sound).state = 'suspended';
      sound.playCue('reward');
      expect(ctxOf(sound).resume).toHaveBeenCalled();
      expect(ctxOf(sound).sources[0].start).toHaveBeenCalled();
    });
  });

  it('the student app ships exactly the takes the service plays', () => {
    const dir = resolve(
      __dirname,
      '../../../../apps/student/public/assets/sfx',
    );
    const shipped = readdirSync(dir).filter((f) => f.endsWith('.mp3'));
    const expected = [...SOUND_CUE_NAMES, ...PET_VOICE_CUES]
      .flatMap(cueFiles)
      .map((f) => `${f}.mp3`);
    expect(shipped.sort()).toEqual(expected.sort());
  });

  it('petVoiceCue: species voice, monster voice for the rest', () => {
    expect(petVoiceCue({ kind: 'species', species: 'gato' })).toBe('pet-gato');
    expect(petVoiceCue({ kind: 'monstro' })).toBe('pet-monstro');
    expect(petVoiceCue({ kind: 'species', species: 'new' })).toBe(
      'pet-monstro',
    );
  });
});

describe('haptics preference', () => {
  afterEach(() => {
    localStorage.removeItem('codify.haptics');
    TestBed.resetTestingModule();
  });

  it('haptics default on, persists off', () => {
    TestBed.configureTestingModule({});
    const m = TestBed.inject(MotionAndSoundService);
    expect(m.hapticsEnabled()).toBe(true);
    m.setHapticsPref('off');
    expect(m.hapticsEnabled()).toBe(false);
    expect(localStorage.getItem('codify.haptics')).toBe('off');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    expect(TestBed.inject(MotionAndSoundService).hapticsEnabled()).toBe(false);
  });

  it('HapticsService.impact is a no-op when haptics are off', async () => {
    const impact = jest.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: HAPTICS_ADAPTER, useValue: { impact } }],
    });
    TestBed.inject(MotionAndSoundService).setHapticsPref('off');
    await TestBed.inject(HapticsService).impact('heavy');
    expect(impact).not.toHaveBeenCalled();
  });
});

describe('HapticsService', () => {
  afterEach(() => {
    delete (globalThis as { Capacitor?: unknown }).Capacitor;
    TestBed.resetTestingModule();
  });

  it('prefers an injected adapter', async () => {
    const impact = jest.fn();
    TestBed.configureTestingModule({
      providers: [{ provide: HAPTICS_ADAPTER, useValue: { impact } }],
    });
    await TestBed.inject(HapticsService).impact('heavy');
    expect(impact).toHaveBeenCalledWith('heavy');
  });

  it('uses the Capacitor bridge plugin on native without importing anything', async () => {
    const impact = jest.fn().mockResolvedValue(undefined);
    (globalThis as { Capacitor?: unknown }).Capacitor = {
      isNativePlatform: () => true,
      Plugins: { Haptics: { impact } },
    };
    TestBed.configureTestingModule({});
    await TestBed.inject(HapticsService).impact('light');
    expect(impact).toHaveBeenCalledWith({ style: 'LIGHT' });
  });

  it('falls back to navigator.vibrate and never throws', async () => {
    const vibrate = jest.fn();
    Object.defineProperty(navigator, 'vibrate', {
      value: vibrate,
      configurable: true,
    });
    TestBed.configureTestingModule({
      providers: [
        {
          provide: HAPTICS_ADAPTER,
          useValue: { impact: () => Promise.reject(new Error('x')) },
        },
      ],
    });
    await TestBed.inject(HapticsService).impact('medium');
    expect(vibrate).toHaveBeenCalledWith(20);
  });
});

describe('QuestService', () => {
  beforeEach(() => TestBed.configureTestingModule({}));
  afterEach(() => TestBed.resetTestingModule());
  const q = (id: string, progress: number, target = 3) => ({
    id,
    kind: 'LESSONS',
    title: id,
    target,
    progress,
    completed: false,
    xpReward: 10,
    coinReward: 5,
  });

  it('tracks progress and reports newly completed quests', () => {
    const quests = TestBed.inject(QuestService);
    quests.set([q('a', 1), q('b', 3), q('c', 0)]);
    expect(quests.completedCount()).toBe(1);
    expect(quests.progressPct()).toBe(44);
    const done = quests.applyProgress([
      { id: 'a', progress: 5 },
      { id: 'zzz', progress: 1 },
    ]);
    expect(done.map((d) => d.id)).toEqual(['a']);
    expect(quests.quests()[0].progress).toBe(3);
    expect(quests.allComplete()).toBe(false);
    quests.applyProgress([{ id: 'c', completed: true }]);
    expect(quests.allComplete()).toBe(true);
    quests.clear();
    expect(quests.progressPct()).toBe(0);
    expect(quests.allComplete()).toBe(false);
  });
});

describe('LeagueService', () => {
  beforeEach(() => TestBed.configureTestingModule({}));
  afterEach(() => TestBed.resetTestingModule());

  it('computes zones, sorts members and bumps my weekly XP', () => {
    const league = TestBed.inject(LeagueService);
    expect(league.myZone()).toBeNull();
    league.set({
      tier: 'SILVER',
      weekStart: '2026-10-05',
      resetAt: '2026-10-12',
      promoteCount: 2,
      demoteCount: 2,
      cohortSize: 6,
      myRank: 2,
      myWeeklyXp: 90,
      members: [
        {
          userId: 'u2',
          displayName: 'Me',
          weeklyXp: 90,
          level: 3,
          rank: 2,
          isMe: true,
        },
        {
          userId: 'u1',
          displayName: 'Ana',
          weeklyXp: 120,
          level: 4,
          rank: 1,
          isMe: false,
        },
      ],
    });
    expect(league.members().map((m) => m.userId)).toEqual(['u1', 'u2']);
    expect(league.myZone()).toBe('promote');
    league.addMyWeeklyXp(15);
    league.addMyWeeklyXp(-5);
    expect(league.me()?.weeklyXp).toBe(105);
    expect(league.league()?.myWeeklyXp).toBe(105);
  });

  it('zoneForRank', () => {
    expect(zoneForRank(1, 30, 5, 5)).toBe('promote');
    expect(zoneForRank(15, 30, 5, 5)).toBe('safe');
    expect(zoneForRank(26, 30, 5, 5)).toBe('demote');
    expect(zoneForRank(30, 30, 5, 0)).toBe('safe');
  });
});

describe('OverlayHostService', () => {
  beforeEach(() => TestBed.configureTestingModule({}));
  afterEach(() => TestBed.resetTestingModule());

  it('queues overlays and resolves each on its own dismissal', async () => {
    const host = TestBed.inject(OverlayHostService);
    const order: string[] = [];
    const a = host.showLevelUp({ newLevel: 2 }).then(() => order.push('a'));
    const b = host
      .showBadgeUnlock({ id: 'x', name: 'X', icon: 'trophy' })
      .then(() => order.push('b'));
    expect(host.current()?.kind).toBe('level-up');
    expect(host.queued).toBe(1);
    host.dismiss();
    await a;
    expect(host.current()?.kind).toBe('badge-unlock');
    host.clear();
    await b;
    expect(order).toEqual(['a', 'b']);
    expect(host.current()).toBeNull();
  });
});
