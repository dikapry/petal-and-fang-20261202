// config.js — every number and colour the garden uses, in one place. The screen is fixed at
// 1280x720 and the page letterboxes it, so all sizes here are logical pixels.

export const FIELD = { width: 1280, height: 720 };

/** Botanical noir: ink and moss, bone and ember, gold for what is worth risking a petal on. */
export const PALETTE = {
  ink: '#070b08',
  moss: '#12201a',
  mossDeep: '#0a120d',
  leaf: '#1d3326',
  leafLit: '#2c4a33',
  bone: '#f2e8d5',
  boneDeep: '#d8cbb0',
  boneDim: '#a99e88',
  ember: '#e4572e',
  emberHot: '#ff7a44',
  gold: '#f2b134',
  goldPale: '#ffd98a',
  teal: '#2a9d8f',
  emerald: '#3fa66a',
  violet: '#7d5ba6',
  rust: '#b4552f',
  steel: '#3f6f8f',
  danger: '#d7263d',
  amber: '#ffb703',
};

export const FONT_SERIF = 'Georgia, "Times New Roman", serif';
export const FONT_MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

/** Where the bloom sits. The maw is the point every bug crawls toward. */
export const FLOWER = {
  x: 640,
  mouthY: 566,
  stemY: 700,
  biteRadius: 96,
  petals: 9,
};

/** The tongue: one thick vine, a bulb at the tip, and a hard cooldown so a snap is a choice. */
export const TONGUE = {
  maxLength: 620,
  outSpeed: 2500,
  backSpeed: 2350,
  cooldown: 0.19,
  catchRadius: 17,
  widthBase: 22,
  widthTip: 6,
};

export const LIVES = 3;

export const COMBO = { max: 9, window: 4.2 };

/** A catch inside this radius of the maw pays half again: the scoring system rewards risk. */
export const CLOSE_CALL = 150;

export const BEE = { speed: 118, radius: 23, touch: 92, pollinate: 60, stingPenalty: 1 };

/** hp, radius, speed, how wide the weave is, and what a kill is worth before the combo. */
export const BUG_TYPES = {
  crawler: { hp: 1, radius: 25, speed: 70, sway: 26, score: 10 },
  armored: { hp: 2, radius: 30, speed: 48, sway: 18, score: 30 },
  golden: { hp: 1, radius: 21, speed: 104, sway: 40, score: 70 },
};

export const WAVE = { bugs: 12, seconds: 30, nightEvery: 5 };

export const BEST_KEY = 'petal-and-fang.best.v1';

/** The four staged frames the screenshots are taken from: every one is the real renderer. */
export const SHOT_SCENES = ['title', 'cover', 'swarm', 'gameover'];

/** Pointer-space alias used by input.js. */
export const VIEW = FIELD;
