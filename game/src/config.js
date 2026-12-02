// Every tuning number, colour and typeface in one place. The playfield is a fixed 1280x720
// logical garden; the renderer scales it to the window, so no rule depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The flower head and its maw. The tongue is rooted at the mouth, not the bloom's centre. */
export const FLOWER = {
  x: 640,
  y: 436,
  mouthY: 452,
  head: 96,
  potTop: 624,
  potBase: 708,
  sway: 0.028,
};

export const LIVES = 3;
export const PETAL_COUNT = 6;

export const TONGUE = {
  maxLength: 432,
  minLength: 56,
  extend: 0.12,
  retract: 0.18,
  cooldown: 0.22,
  catchRadius: 24,
  tipRadius: 11,
};

export const COMBO = { max: 9, window: 3.5 };
export const CLOSE_CALL = 90;

export const WAVE = { bugs: 12, seconds: 30, nightEvery: 5 };

/** One bug's shape, pace and price. `sway` is how hard it weaves on its way in. */
export const BUG_TYPES = {
  crawler: { hp: 1, speed: 58, radius: 17, score: 10, sway: 26, name: 'beetle' },
  armored: { hp: 2, speed: 43, radius: 21, score: 25, sway: 15, name: 'shellback' },
  golden: { hp: 1, speed: 122, radius: 15, score: 50, sway: 64, name: 'golden beetle' },
};

/** The bee is never food. Touching it with the tongue costs a petal; letting it reach the maw pays. */
export const BEE = { radius: 18, speed: 182, pollinate: 25, touch: 54 };

export const PALETTE = {
  ink: '#0b0f0c',
  moss: '#16241a',
  bone: '#f2e8d5',
  ember: '#e4572e',
  gold: '#f2b134',
  teal: '#2a9d8f',
  amber: '#ffb703',
  danger: '#d7263d',
  // Derived shades, all mixed from the seven above.
  inkSoft: '#111a13',
  leafDeep: '#0d1710',
  leaf: '#14251a',
  leafLit: '#1e3524',
  leafEdge: '#29452f',
  stem: '#1c3524',
  stemLit: '#2d5135',
  pot: '#6d3327',
  potDark: '#47221c',
  potLit: '#8a4433',
  soil: '#20150f',
  boneDim: '#c9bca1',
  boneDeep: '#9e907a',
  coral: '#ff7d8a',
  coralDeep: '#c9455a',
  goldPale: '#ffe0a1',
  tealPale: '#7fd6c9',
  steel: '#8d9a7a',
  violet: '#7a5fa8',
  emerald: '#3f9e63',
  rust: '#b04a2f',
};

export const FONT_SERIF = 'Georgia, "Times New Roman", serif';
export const FONT_MONO = '"Courier New", "Lucida Console", monospace';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'petal-and-fang.best';

/** The width of the contact-sheet-friendly HUD margins. */
export const HUD = { margin: 34 };
