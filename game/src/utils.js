// utils.js — the maths, the seeded generator and the small drawing helpers every module shares.

export const TAU = Math.PI * 2;

export const clamp = (value, low, high) => (value < low ? low : value > high ? high : value);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => (b === a ? 0 : clamp((v - a) / (b - a), 0, 1));
export const distance = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
export const distance2 = (ax, ay, bx, by) => (bx - ax) * (bx - ax) + (by - ay) * (by - ay);

/** Frame-rate independent easing toward a target: the workhorse for sway and bloom. */
export const damp = (current, target, lambda, dt) => lerp(current, target, 1 - Math.exp(-lambda * dt));

export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeOutBack = (t) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2);
export const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;

/** mulberry32: a tiny deterministic generator, so a staged screenshot paints the same twice. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const range = (random, low, high) => low + random() * (high - low);
export const pick = (random, list) => list[Math.floor(random() * list.length) % list.length];
export const chance = (random, p) => random() < p;

/** Shortest distance from a point to a segment: the tongue's bulb sweeps one every frame. */
export function pointSegmentDistance(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const length2 = dx * dx + dy * dy;
  if (length2 === 0) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / length2, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function hexToRgb(hex) {
  const raw = hex.replace('#', '');
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

export function rgba(hex, alpha) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Mixes two hex colours; t=0 is a, t=1 is b. */
export function mix(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const channel = (v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
  return `#${channel(lerp(A.r, B.r, t))}${channel(lerp(A.g, B.g, t))}${channel(lerp(A.b, B.b, t))}`;
}

/** 18,450 — the way an arcade cabinet shows a score. */
export function formatScore(n) {
  return Math.max(0, Math.floor(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export const pad2 = (n) => String(Math.floor(n)).padStart(2, '0');

/** A leaf or petal pointing along +x from the origin, with a soft chubby body. */
export function petalPath(context, length, width, sharpness = 0.55) {
  context.beginPath();
  context.moveTo(0, 0);
  context.bezierCurveTo(length * 0.22, -width, length * (0.74 - sharpness * 0.08), -width * 0.86, length, 0);
  context.bezierCurveTo(length * (0.74 - sharpness * 0.08), width * 0.86, length * 0.22, width, 0, 0);
  context.closePath();
}

/** A soft elliptical shadow so every creature sits on the garden floor. */
export function groundShadow(context, x, y, rx, ry, alpha = 0.32) {
  context.save();
  context.globalAlpha = alpha;
  context.fillStyle = '#04070a';
  context.beginPath();
  context.ellipse(x, y, rx, ry, 0, 0, TAU);
  context.fill();
  context.restore();
}
