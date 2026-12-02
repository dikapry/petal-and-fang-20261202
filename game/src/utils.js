// Small maths and drawing helpers shared by the simulation and the renderer. Nothing here knows
// what a bug or a petal is; keeping it that way is what lets the scene stagers place real entities.

export const TAU = Math.PI * 2;

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/** Frame-rate independent approach: moves `value` toward `target` at `rate` per second. */
export function damp(value, target, rate, dt) {
  return lerp(value, target, 1 - Math.exp(-rate * dt));
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t) {
  const u = 1 - t;
  return 1 - u * u * u;
}

export function easeInCubic(t) {
  return t * t * t;
}

export function easeOutBack(t) {
  const c = 1.70158;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Distance from a point to a line segment: the tongue's catch test. */
export function pointSegmentDistance(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lengthSq = abx * abx + aby * aby;
  const t = lengthSq === 0 ? 0 : clamp(((px - ax) * abx + (py - ay) * aby) / lengthSq, 0, 1);
  return Math.hypot(px - (ax + abx * t), py - (ay + aby * t));
}

/** A small, fast seeded generator (mulberry32). The same seed always grows the same garden. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function range(random, low, high) {
  return low + (high - low) * random();
}

export function pick(random, items) {
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))];
}

export function hashSeed(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function roundRectPath(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.quadraticCurveTo(x + width, y, x + width, y + r);
  context.lineTo(x + width, y + height - r);
  context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  context.lineTo(x + r, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
}

/** A leaf outline pointing up from (0, 0), its tip at (0, -length). */
export function leafPath(context, length, width) {
  context.beginPath();
  context.moveTo(0, 0);
  context.bezierCurveTo(width * 0.9, -length * 0.2, width * 0.72, -length * 0.78, 0, -length);
  context.bezierCurveTo(-width * 0.72, -length * 0.78, -width * 0.9, -length * 0.2, 0, 0);
  context.closePath();
}

/** A petal outline: a rounded teardrop from the head's centre to its tip. */
export function petalPath(context, length, width) {
  context.beginPath();
  context.moveTo(0, 0);
  context.bezierCurveTo(width * 0.85, -length * 0.22, width * 0.72, -length * 0.82, 0, -length);
  context.bezierCurveTo(-width * 0.72, -length * 0.82, -width * 0.85, -length * 0.22, 0, 0);
  context.closePath();
}

/** Canvas text with manual letter spacing, so the title can breathe without a webfont. */
export function spacedText(context, text, x, y, spacing, align = 'center') {
  const widths = [];
  let total = 0;
  for (const character of text) {
    const width = context.measureText(character).width;
    widths.push(width);
    total += width + spacing;
  }
  total -= spacing;
  let cursor = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  const previousAlign = context.textAlign;
  context.textAlign = 'left';
  let index = 0;
  for (const character of text) {
    context.fillText(character, cursor, y);
    cursor += widths[index] + spacing;
    index += 1;
  }
  context.textAlign = previousAlign;
}
