// The recordings behind the Codify sound kit, all CC0 1.0, by Versilian
// Studios: VCSL and VSCO 2 Community Edition. Each entry is
// `[library, path, true pitch]`; the pitch (MIDI, with cents) was measured,
// because the file names use another octave and real bars are a bit off.

export const LIBRARIES = {
  VCSL: 'sgossner/VCSL/7f9e4b50cf48d03092cbcb8091c77bc67cd81409',
  VSCO: 'sgossner/VSCO-2-CE/52ceb8232052f43e60090dbdccc6eff7d0252ac2',
};

const struck = 'Idiophones/Struck Idiophones';
const blown = 'Aerophones/Edge-blown Aerophones';
const each = (lib, path, roots) =>
  Object.entries(roots).map(([name, midi]) => [
    lib,
    path.replace('*', name),
    midi,
  ]);
const hits = (lib, dir, names) =>
  names.map((name) => [lib, `${dir}/${name}.wav`, 60]);

export const INSTRUMENTS = {
  marimba: each(
    'VCSL',
    `${struck}/Marimba/Marimba_hit_Outrigger_*_med_01.wav`,
    { G2: 54.97, F3: 64.97, C4: 72.04, G4: 79, B4: 83.02, F5: 89.02 },
  ),
  glock: each('VCSL', `${struck}/Glockenspiel/glock_soft_*.wav`, {
    C5_02: 84.13,
    G5_01: 91.13,
    C6_01: 96.16,
    G6_01: 103.16,
  }),
  vibes: each(
    'VCSL',
    `${struck}/Vibraphone/Soft Mallets/Vibes_soft_*_Main.wav`,
    {
      C3_v1_rr2: 60.02,
      G3_v1_rr1: 67.01,
      D4_v1_rr1: 74,
      A4_v1_rr1: 81.02,
      E5_v1_rr1: 88.02,
    },
  ),
  harp: each(
    'VCSL',
    'Chordophones/Composite Chordophones/Concert Harp/KSHarp_*_mf1.wav',
    {
      G3: 54.99,
      D4: 61.9,
      F4: 65.01,
      C5: 71.93,
      E5: 75.89,
      G5: 78.95,
      B5: 82.95,
      D6: 85.95,
      F6: 88.98,
    },
  ),
  pizz: each('VSCO', 'Strings/Violin Section/Pizz/VlnEns_Pizz_*.wav', {
    A2_v1_rr1: 57.03,
    D3_v1_rr1: 61.95,
    'F#3_v1_rr1': 65.99,
    A3_v1_rr2: 68.96,
    C4_v1_rr1: 72.01,
    G4_v1_rr2: 79.03,
  }),
  lowPizz: each(
    'VSCO',
    'Strings/Viola Section/pizz/ViolaEns_pizz_*_v1_rr1.wav',
    {
      C2: 48.07,
      G2: 54.86,
      D3: 62,
      F3: 65.02,
    },
  ),
  trumpet: each('VSCO', 'Brass/Trumpet/sus/Sum_SHTrumpet_sus_*_v1_rr1.wav', {
    G3: 67.05,
    'A#3': 69.96,
    D4: 74,
    F4: 77,
  }),
  trumpetShort: each(
    'VSCO',
    'Brass/Trumpet/stac/Sum_SHTrumpet_stac_*_v1_rr1.wav',
    {
      G3: 67,
      'A#3': 69.99,
      D4: 74.03,
      F4: 77.08,
    },
  ),
  horn: each('VSCO', 'Brass/F Horn/sus/MOHorn_sus_*_v2_1.wav', {
    D2: 49.9,
    A2: 56.9,
    C3: 59.91,
  }),
  trombone: each(
    'VSCO',
    'Brass/Tenor Trombone/stac/tenortbn_stac_*_v2_rr1.wav',
    {
      'A#1': 46,
      F2: 53.01,
      'A#2': 58,
      D3: 62,
    },
  ),
  clap: hits('VCSL', `${struck}/Claps`, ['Clap_rr1', 'Clap_rr2', 'Clap_rr3']),
  tambourine: hits('VCSL', `${struck}/Tambourine 1`, [
    'Tamb1_Shake_rr1_Mid',
    'Tamb1_Shake_rr2_Mid',
  ]),
  sleigh: hits('VCSL', `${struck}/Sleigh Bells`, [
    'Sleighbells_Hit_rr1_Mid',
    'Sleighbells_Hit_rr2_Mid',
  ]),
  woodblock: hits('VCSL', `${struck}/Woodblock`, [
    'wood_click_pp_rr1',
    'wood_click_pp_rr2',
    'wood_click_pp_rr3',
  ]),
  slitDrum: hits('VCSL', `${struck}/Slit Drum`, [
    'LogDrumLo_MedM_v2_rr1_Sum',
    'LogDrumHi_MedM_v2_rr1_Sum',
  ]),
  ratchet: hits('VCSL', `${struck}/Ratchet`, [
    'Ratchet1_Crank_rr1_Mid',
    'Ratchet1_Crank_rr3_Mid',
  ]),
  guiro: hits('VCSL', `${struck}/Guiro/Legacy`, [
    'guiro_short',
    'guiro_short2',
    'guiro_short4',
    'guiro_short5',
  ]),
  shaker: hits('VCSL', `${struck}/Shaker, Small`, [
    'Mid_ShakerDouble_Down_rr1',
    'Mid_ShakerDouble_Down_rr2',
  ]),
  chimes: hits('VCSL', `${struck}/Mark Trees/Legacy`, ['windchimes_fastAsc1']),
  bellTree: hits('VCSL', `${struck}/Bell Tree/Stroke`, [
    'BellTree_Stroke_4_Mid',
  ]),
  cymbal: hits('VCSL', `${struck}/Suspended Cymbal 1`, ['susCymb1_hit_mp1']),
  swell: hits('VCSL', `${struck}/Suspended Cymbal 1`, ['susCymb1_cresc_1.5s']),

  // The pets' instruments.
  recorder: each(
    'VCSL',
    `${blown}/Baroque Soprano Recorder/Staccato/SopRecorder_Stac_*_rr1_Main.wav`,
    { 'A#4': 82.04, C5: 84.06, E5: 88.01 },
  ),
  ocarina: each(
    'VCSL',
    `${blown}/Ocarina, Typical/Sustains/SusVib/StdOcarina_SusVib_*.wav`,
    { A3: 68.84, C4: 72.14, E4: 76.06 },
  ),
  piccolo: each('VSCO', 'Woodwinds/Piccolo/Stac/piccolo_*_staccato1.wav', {
    'A#4': 81.98,
    G5: 91.12,
  }),
  clarinet: each(
    'VSCO',
    'Woodwinds/Clarinet/susLong/DCClar_susLong_*_v2_rr1_sum.wav',
    { 'A#3': 70.03, D4: 74.04 },
  ),
  oboe: each('VSCO', 'Woodwinds/Oboe/Stacc/Oboe_Stacc_*_Main.wav', {
    D3_v2_rr1: 62.06,
    F3_v2_rr2: 65.04,
    'A#3_v2_rr1': 69.99,
  }),
  bassoon: each('VSCO', 'Woodwinds/Bassoon/stac/PSBassoon_*_v2_rr1.wav', {
    E2: 52,
    C3: 59.98,
  }),
  buzz: each('VSCO', 'Brass/OldTrombone/Buzz/Trombone_Buzz_*_v1_1.wav', {
    'A#2': 58.02,
  }),
  fmPiano: each('VCSL', 'Electrophones/TX81Z/FM Piano/FMPiano_*_vl1.wav', {
    C5: 72.01,
    E5: 76.02,
    C6: 84.03,
  }),
};
