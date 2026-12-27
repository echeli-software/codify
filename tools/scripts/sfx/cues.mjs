// The score of the Codify sound kit, for the recorded instruments in
// instruments.mjs. Everything tuned is in C major pentatonic (C D E G A), so
// cues that overlap never clash and `correct` can climb the scale. Rules
// (docs/10 §4): warm and hand-played, and the more often a cue plays the
// shorter and quieter it is.

// MIDI notes.
const [C3, G3, C4, D4, E4, G4, A4] = [48, 55, 60, 62, 64, 67, 69];
const [C5, D5, E5, G5, A5] = [72, 74, 76, 79, 81];
const [C6, D6, E6, G6, C7] = [84, 86, 88, 91, 96];

// Loudness targets (dB, loudest 100 ms).
const UI = -31;
const FEEDBACK = -18;
const REWARD = -16;
const BIG = -14.5;
const PET = -19;

/** One take: length, loudness, reverb, and the notes played. */
const cue = (length, level, wet, score) => ({ length, level, wet, score });

/** Notes `[at, midi, gain]` on one instrument. */
const line = (play, name, notes, options = {}) => {
  for (const [at, midi, gain = 1] of notes)
    play(name, at, midi, { ...options, gain: gain * (options.gain ?? 1) });
};
/** Several notes together, slightly rolled. */
const chord = (play, name, at, notes, options = {}) =>
  notes.forEach((midi, i) => play(name, at + i * 0.007, midi, options));

const ramp = (from, to, over) => (t) =>
  from + (to - from) * Math.min(1, t / over);

const tap = (midi) =>
  cue(0.3, UI, 0.12, (play) => {
    play('marimba', 0, midi, { len: 0.06, release: 0.04 });
    play('woodblock', 0, 57, { gain: 0.25, len: 0.03, release: 0.02 });
  });

const coin = (a, b) =>
  cue(1, FEEDBACK - 2, 0.22, (play) => {
    play('glock', 0, a, { gain: 0.6, len: 0.07, release: 0.05, pan: -0.15 });
    play('glock', 0.075, b, { len: 0.25, release: 0.14, pan: 0.1 });
    play('sleigh', 0.07, 62, { gain: 0.22, len: 0.12, release: 0.06 });
    play('marimba', 0.075, b - 12, { gain: 0.35, len: 0.1 });
  });

const wrong = (a, b) =>
  cue(0.6, FEEDBACK - 4, 0.16, (play) => {
    // Two plucks that slump: a shrug, not a buzzer.
    play('lowPizz', 0, a, { len: 0.1, release: 0.05, pan: -0.1 });
    play('lowPizz', 0.13, b, {
      gain: 0.95,
      len: 0.2,
      release: 0.07,
      bend: ramp(0, -1.6, 0.25),
      pan: 0.1,
    });
    play('marimba', 0.13, b, {
      gain: 0.4,
      len: 0.12,
      bend: ramp(0, -1.6, 0.25),
    });
  });

/** Lesson done: a tune on marimba and harp over plucked strings. */
const tune = (notes, bass, final) =>
  cue(1.8, REWARD, 0.3, (play) => {
    const end = notes[notes.length - 1][0];
    line(play, 'marimba', notes, { pan: -0.12 });
    line(play, 'harp', notes, {
      gain: 0.45,
      pan: 0.2,
      len: 0.6,
      release: 0.25,
    });
    play('lowPizz', 0, bass, { gain: 0.6 });
    play('lowPizz', end, C3, { gain: 0.7 });
    chord(play, 'pizz', end, [C4 + 12, E4 + 12, G4 + 12], {
      gain: 0.3,
      pan: 0.25,
    });
    play('glock', end + 0.01, final, {
      gain: 0.32,
      len: 0.4,
      release: 0.25,
      pan: 0.15,
    });
    play('tambourine', end, 60, { gain: 0.16, len: 0.15 });
  });

export const CUES = {
  // ── Interface ──────────────────────────────────────────────────────────
  tap: [tap(C5), tap(D5), tap(A4)],
  toggle: [
    cue(0.35, UI, 0.12, (play) =>
      line(
        play,
        'marimba',
        [
          [0, E5, 0.7],
          [0.055, A5, 0.9],
        ],
        { len: 0.06, release: 0.04 },
      ),
    ),
  ],
  sheetOpen: [
    cue(0.6, UI - 1, 0.25, (play) =>
      line(
        play,
        'harp',
        [
          [0, G4, 0.6],
          [0.035, C5, 0.8],
          [0.07, E5],
        ],
        { len: 0.12, release: 0.08 },
      ),
    ),
  ],

  // ── Answers ────────────────────────────────────────────────────────────
  // One bright hop; SoundService raises it a scale step per right answer.
  correct: [
    cue(1, FEEDBACK, 0.22, (play) => {
      play('marimba', 0, C5, { gain: 0.8, pan: -0.1, loose: 0 });
      play('marimba', 0.09, G5, { pan: 0.1, loose: 0 });
      play('pizz', 0.09, C5, { gain: 0.35, pan: 0.2, loose: 0 });
      play('glock', 0.095, C6, {
        gain: 0.22,
        len: 0.2,
        release: 0.15,
        loose: 0,
      });
    }),
  ],
  wrong: [wrong(G3 + 5, G3), wrong(E4, A4 - 12), wrong(D4, G3)],
  combo: [
    cue(1, FEEDBACK - 5, 0.35, (play) => {
      line(
        play,
        'glock',
        [
          [0, C6, 0.7],
          [0.05, E6, 0.7],
          [0.1, G6, 0.8],
          [0.15, C7, 0.6],
        ],
        { len: 0.12, release: 0.16 },
      );
      play('sleigh', 0.15, 64, { gain: 0.2, len: 0.2, release: 0.1 });
    }),
  ],

  // ── Rewards ────────────────────────────────────────────────────────────
  coin: [coin(G6 - 12, C6), coin(A5, D6), coin(C6, E6)],
  success: [
    cue(1.3, REWARD - 2, 0.28, (play) => {
      const notes = [
        [0, G4, 0.7],
        [0.1, C5, 0.85],
        [0.2, E5],
      ];
      line(play, 'harp', notes, { len: 0.6, release: 0.25, pan: 0.1 });
      line(play, 'marimba', notes, { gain: 0.6, pan: -0.15 });
      play('lowPizz', 0.2, C3, { gain: 0.5 });
      play('glock', 0.21, G5 + 12, { gain: 0.2, len: 0.3, release: 0.2 });
    }),
  ],
  reward: [
    tune(
      [
        [0, C5, 0.8],
        [0.12, E5, 0.8],
        [0.24, G5],
        [0.42, E5, 0.75],
        [0.54, C6],
      ],
      C3,
      E6,
    ),
    tune(
      [
        [0, G4, 0.8],
        [0.12, C5, 0.9],
        [0.3, D5, 0.75],
        [0.42, E5, 0.9],
        [0.6, G5],
      ],
      C3,
      C6,
    ),
    tune(
      [
        [0, E5, 0.8],
        [0.12, D5, 0.7],
        [0.24, E5, 0.8],
        [0.36, G5, 0.9],
        [0.54, A5, 0.8],
        [0.66, C6],
      ],
      G3 - 5,
      G6,
    ),
  ],
  quest: [
    cue(1.7, REWARD, 0.28, (play) => {
      // Clap, clap, done!
      for (const at of [0, 0.16]) {
        play('clap', at, 60, { gain: 0.5, len: 0.12, release: 0.04 });
        play('lowPizz', at, C3 + 12, { gain: 0.7, len: 0.1, release: 0.04 });
        play('marimba', at, G4, { gain: 0.7, len: 0.1, release: 0.04 });
      }
      chord(play, 'marimba', 0.38, [C5, E5, G5], { gain: 0.65 });
      chord(play, 'pizz', 0.38, [C5, G5], { gain: 0.5, pan: 0.2 });
      play('lowPizz', 0.38, C3, { gain: 0.8 });
      play('harp', 0.38, C6, { gain: 0.5, pan: 0.2 });
      play('glock', 0.4, C6, { gain: 0.35, len: 0.3, release: 0.25 });
      play('tambourine', 0.38, 60, { gain: 0.25 });
    }),
  ],
  // The pet reached a new stage: the harp stretches upwards. Plays after the
  // lesson tune, so it stays small.
  grow: [
    cue(1.7, FEEDBACK - 1, 0.35, (play) => {
      [C4, D4, E4, G4, A4, C5, D5, E5, G5, A5, C6].forEach((midi, i) =>
        play('harp', 0.36 * (i / 10) ** 0.85, midi, {
          gain: 0.45 + i * 0.05,
          pan: -0.3 + i * 0.06,
          len: 0.5,
          release: 0.3,
          loose: 0.3,
        }),
      );
      play('glock', 0.4, E6, { gain: 0.35, len: 0.3, release: 0.25 });
      play('bellTree', 0.36, 60, { gain: 0.15, len: 0.5, release: 0.25 });
    }),
  ],
  streak: [
    cue(1.9, REWARD, 0.3, (play) => {
      // A flame catches (cymbal swell), then a warm chord.
      play('swell', 0, 60, {
        gain: 0.35,
        skip: 0.85,
        attack: 0.25,
        len: 0.42,
        release: 0.12,
      });
      line(
        play,
        'vibes',
        [
          [0.3, G4, 0.8],
          [0.4, C5, 0.9],
          [0.5, E5],
          [0.68, G5],
        ],
        { len: 0.7, release: 0.3 },
      );
      line(
        play,
        'marimba',
        [
          [0.3, G4, 0.8],
          [0.4, C5, 0.9],
          [0.5, E5],
          [0.68, G5],
        ],
        { gain: 0.6, pan: -0.15 },
      );
      play('lowPizz', 0.5, C3, { gain: 0.7 });
      play('lowPizz', 0.68, C3 + 12, { gain: 0.6 });
      play('glock', 0.69, C6, { gain: 0.3, len: 0.3, release: 0.25 });
    }),
  ],
  badge: [
    cue(2.1, REWARD, 0.38, (play) => {
      line(
        play,
        'vibes',
        [
          [0, C5, 0.7],
          [0.1, E5, 0.8],
          [0.2, G5, 0.8],
        ],
        { len: 1, release: 0.35, pan: -0.15 },
      );
      line(
        play,
        'glock',
        [
          [0, G5, 0.5],
          [0.1, C6, 0.5],
          [0.2, E6, 0.55],
          [0.36, G6, 0.5],
        ],
        { len: 0.5, release: 0.3, pan: 0.15 },
      );
      chord(play, 'harp', 0.36, [C4, G4, C5, E5, C6], {
        gain: 0.5,
        len: 1,
        release: 0.3,
      });
      play('bellTree', 0.36, 60, {
        gain: 0.25,
        len: 0.7,
        release: 0.3,
        pan: 0.3,
      });
    }),
  ],
  chest: [
    cue(2.1, REWARD, 0.3, (play) => {
      // Rattle... pop! and the shine falls out.
      play('ratchet', 0, 60, { gain: 0.45, len: 0.2, release: 0.05 });
      play('ratchet', 0.24, 62, { gain: 0.6, len: 0.2, release: 0.04 });
      play('slitDrum', 0.5, 67, {
        gain: 0.7,
        len: 0.1,
        bend: ramp(0, 5, 0.08),
      });
      line(
        play,
        'glock',
        [
          [0.58, C6, 0.7],
          [0.65, E6, 0.6],
          [0.72, G6, 0.6],
          [0.82, C7, 0.45],
        ],
        { len: 0.5, release: 0.3 },
      );
      chord(play, 'harp', 0.58, [C4, G4, E5], {
        gain: 0.7,
        len: 0.9,
        release: 0.3,
      });
      play('lowPizz', 0.58, C3, { gain: 0.7 });
      play('chimes', 0.58, 60, { gain: 0.3, len: 0.7, release: 0.3, pan: 0.2 });
    }),
  ],
  levelUp: [
    cue(2.15, BIG, 0.32, (play) => {
      // Strings and mallets run up the scale, the brass answers "ta-daa".
      const run = [
        [0, C5, 0.7],
        [0.075, D5, 0.7],
        [0.15, E5, 0.8],
        [0.225, G5, 0.85],
        [0.3, A5, 0.9],
      ];
      line(play, 'marimba', run, { pan: -0.2 });
      line(play, 'pizz', run, { gain: 0.5, pan: 0.2 });
      const short = { len: 0.09, release: 0.04 };
      chord(play, 'trumpetShort', 0.42, [G4, C5], { gain: 0.45, ...short });
      play('trombone', 0.42, C4, { gain: 0.45, ...short });
      const held = { len: 0.6, release: 0.12, attack: 0.01 };
      chord(play, 'trumpet', 0.6, [G4, C5, E5], {
        gain: 0.42,
        pan: 0.12,
        ...held,
      });
      chord(play, 'horn', 0.6, [C4, E4], { gain: 0.4, pan: -0.25, ...held });
      play('trombone', 0.6, C4 - 12, { gain: 0.5, ...held });
      play('lowPizz', 0.6, C3, { gain: 0.8 });
      play('cymbal', 0.6, 60, { gain: 0.2, len: 0.6, release: 0.3 });
      play('clap', 0.6, 60, { gain: 0.25 });
      line(
        play,
        'glock',
        [
          [0.6, C6, 0.5],
          [0.72, E6, 0.4],
          [0.82, G6, 0.4],
          [0.92, C7, 0.35],
        ],
        { len: 0.4, release: 0.3 },
      );
    }),
  ],
  league: [
    cue(2.15, BIG, 0.32, (play) => {
      // A little parade: da-da-da-DAA.
      for (const at of [0, 0.14, 0.28]) {
        chord(play, 'trumpetShort', at, [G4, D5], {
          gain: 0.45,
          len: 0.08,
          release: 0.03,
        });
        play('trombone', at, G3, { gain: 0.45, len: 0.08, release: 0.03 });
        play('tambourine', at, 60, { gain: 0.25, len: 0.1, release: 0.04 });
        play('lowPizz', at, G3, { gain: 0.5, len: 0.1 });
      }
      const held = { len: 0.7, release: 0.12, attack: 0.01 };
      chord(play, 'trumpet', 0.47, [C5, E5, G5], {
        gain: 0.42,
        pan: 0.12,
        ...held,
      });
      chord(play, 'horn', 0.47, [C4, G4 - 12], {
        gain: 0.42,
        pan: -0.25,
        ...held,
      });
      play('trombone', 0.47, C3, { gain: 0.5, ...held });
      play('cymbal', 0.47, 60, { gain: 0.26, len: 0.7, release: 0.3 });
      play('clap', 0.47, 60, { gain: 0.25 });
      line(
        play,
        'marimba',
        [
          [0.47, C5, 0.7],
          [0.7, E5, 0.6],
          [0.82, G5, 0.6],
          [0.94, C6, 0.8],
        ],
        { pan: -0.15 },
      );
      play('glock', 0.95, G6, { gain: 0.35, len: 0.4, release: 0.3 });
    }),
  ],

  // ── Pets ───────────────────────────────────────────────────────────────
  // As in "Peter and the Wolf", each species is an instrument. Two takes.
  'pet-capivara': [0, 1].map((take) =>
    cue(0.8, PET, 0.2, (play) => {
      // Recorder: capybaras really do whistle.
      play('recorder', 0, C6 - 5, {
        gain: 0.7,
        len: 0.09,
        release: 0.02,
        bend: ramp(-3, 1, 0.09),
      });
      play('recorder', 0.15, take ? C6 + 2 : C6, {
        len: 0.2,
        release: 0.03,
        bend: ramp(-5, 0, 0.13),
      });
    }),
  ),
  'pet-gato': [0, 1].map((take) =>
    cue(0.95, PET, 0.2, (play) => {
      // Clarinet: a sliding "me-ow".
      const len = take ? 0.3 : 0.46;
      play('clarinet', 0, take ? A4 + 5 : A4 + 3, {
        len,
        release: 0.05,
        attack: 0.03,
        skip: 0.12,
        bend: (t) =>
          take
            ? -5 + 7 * Math.min(1, t / 0.26)
            : t < 0.17
              ? -5 + 7 * Math.sin((t / 0.17) * (Math.PI / 2))
              : 2 - 8 * ((t - 0.17) / 0.32),
      });
    }),
  ),
  'pet-pato': [0, 1].map((take) =>
    cue(0.85, PET, 0.16, (play) => {
      // Oboe: "quack-quack".
      const quack = (at, midi, len, gain) =>
        play('oboe', at, midi, {
          gain,
          len,
          release: 0.025,
          bend: (t) => 1.5 - 14 * Math.max(0, t - 0.03),
        });
      quack(0, D4 + 1, 0.13, 1);
      quack(0.2, take ? E4 + 1 : C4 + 1, take ? 0.08 : 0.17, 0.9);
      if (take) quack(0.33, D4 + 1, 0.15, 0.9);
    }),
  ),
  'pet-sapo': [0, 1].map((take) =>
    cue(0.8, PET, 0.16, (play) => {
      // Guiro and slit drum: "rib-bit".
      play('guiro', 0, 54, { len: 0.16, release: 0.03 });
      play('slitDrum', 0.13, 60, { gain: 0.55, len: 0.08 });
      play('guiro', 0.25, take ? 63 : 59, {
        gain: 0.95,
        len: 0.14,
        release: 0.03,
      });
      play('slitDrum', 0.36, take ? 69 : 66, {
        gain: 0.7,
        len: 0.12,
        bend: ramp(0, 3, 0.08),
      });
    }),
  ),
  'pet-coruja': [0, 1].map((take) =>
    cue(1.2, PET, 0.35, (play) => {
      // Ocarina: "hoo-hooo".
      play('ocarina', 0, G4, {
        gain: 0.8,
        len: 0.13,
        release: 0.03,
        attack: 0.02,
        bend: ramp(-1.5, 0, 0.06),
      });
      play('ocarina', 0.22, take ? C5 : G4, {
        len: 0.4,
        release: 0.07,
        attack: 0.03,
        bend: (t) => (t < 0.1 ? -1.5 + 15 * t : -2 * Math.max(0, t - 0.3)),
      });
    }),
  ),
  'pet-morcego': [0, 1].map((take) =>
    cue(0.75, PET - 3, 0.25, (play) => {
      // Piccolo: a tiny giggle.
      const notes = take ? [E6, G6, E6, G6, C7 - 3] : [G6, E6, G6];
      notes.forEach((midi, i) =>
        play('piccolo', i * 0.08, midi - 5, {
          gain: 0.8,
          len: 0.045,
          release: 0.015,
          pan: i % 2 ? 0.2 : -0.2,
          bend: ramp(-2, 1, 0.05),
        }),
      );
    }),
  ),
  'pet-polvo': [0, 1].map((take) =>
    cue(0.95, PET, 0.3, (play) => {
      // Slit drum and plucked strings: bubbles.
      const bubbles = take
        ? [
            [0, 62],
            [0.1, 69],
            [0.18, 65],
            [0.31, 74],
          ]
        : [
            [0, 64],
            [0.12, 60],
            [0.22, 67],
            [0.31, 70],
            [0.39, 76],
          ];
      bubbles.forEach(([at, midi], i) => {
        play('slitDrum', at, midi, {
          len: 0.06,
          release: 0.03,
          pan: i % 2 ? 0.25 : -0.25,
          bend: ramp(0, 9, 0.09),
        });
        play('pizz', at, midi + 10, {
          gain: 0.35,
          len: 0.06,
          release: 0.03,
          bend: ramp(0, 9, 0.09),
        });
      });
    }),
  ),
  'pet-robo': [0, 1].map((take) =>
    cue(0.95, PET, 0.16, (play) => {
      // The one electronic voice: FM piano, and a cog turning.
      const notes = take
        ? [
            [0, G5],
            [0.09, E5],
            [0.18, C6],
          ]
        : [
            [0, E5],
            [0.1, A5],
            [0.2, G5],
            [0.3, G5],
          ];
      line(play, 'fmPiano', notes, { len: 0.05, release: 0.02, loose: 0 });
      play('fmPiano', take ? 0.29 : 0.41, C5, {
        len: 0.14,
        release: 0.03,
        bend: ramp(0, 12, 0.14),
      });
      play('ratchet', take ? 0.29 : 0.41, 70, {
        gain: 0.22,
        len: 0.12,
        release: 0.03,
      });
    }),
  ),
  'pet-dragao': [0, 1].map((take) =>
    cue(1, PET, 0.2, (play) => {
      // Lips buzzing in a trombone mouthpiece: a very small roar, then a puff.
      play('buzz', 0, take ? 63 : 60, {
        len: 0.34,
        release: 0.04,
        attack: 0.03,
        skip: 0.12,
        bend: (t) =>
          t < 0.14 ? -5 + 50 * t : 2 - (take ? -8 : 22) * (t - 0.14),
      });
      play('shaker', 0.42, 52, { gain: 0.4, len: 0.2, release: 0.05 });
    }),
  ),
  'pet-axolote': [0, 1].map((take) =>
    cue(1.1, PET, 0.32, (play) => {
      // Vibraphone under water.
      const wobble = (t) => 0.7 * Math.sin(2 * Math.PI * 7 * t);
      play('vibes', 0, G4, {
        gain: 0.6,
        len: 0.08,
        release: 0.04,
        bend: ramp(0, 5, 0.08),
      });
      play('vibes', 0.12, take ? C5 : E5, {
        len: 0.36,
        release: 0.1,
        bend: (t) => wobble(t) + (take ? 1 : -1) * 9 * t,
      });
    }),
  ),
  'pet-monstro': [0, 1].map((take) =>
    cue(0.85, PET, 0.2, (play) => {
      // Bassoon: "bwo-wop?"
      play('bassoon', 0, C3 + 5, {
        len: 0.15,
        release: 0.03,
        bend: ramp(-4, 1, 0.12),
      });
      play('bassoon', 0.21, C3 + 7, {
        len: 0.2,
        release: 0.04,
        bend: take ? ramp(3, -3, 0.2) : ramp(-2, 6, 0.18),
      });
    }),
  ),

  // ── Notification ───────────────────────────────────────────────────────
  // "Co-di-fy": three notes, up and settling. Heard outside the app, among
  // other apps' sounds, so it is short and carries on a phone speaker. Keep
  // it last: a cue's place in this list seeds its small timing variations.
  notify: [
    cue(1.6, FEEDBACK, 0.26, (play) => {
      const notes = [
        [0, C5, 0.8],
        [0.13, G5],
        [0.34, E5, 0.9],
      ];
      line(play, 'marimba', notes, { pan: -0.1 });
      line(play, 'vibes', notes, { gain: 0.5, len: 0.6, release: 0.3 });
      line(play, 'harp', notes, { gain: 0.35, len: 0.5, release: 0.25 });
      play('glock', 0.345, G6 - 12, {
        gain: 0.25,
        len: 0.4,
        release: 0.3,
        pan: 0.15,
      });
    }),
  ],
};
