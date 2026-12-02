// The layered garden behind every screen: ink sky, a dim bone moon, overlapping leaf silhouettes,
// hanging vines, drifting spores and a warm pool of light under the bloom. It is generated once
// from a fixed seed and animated only by time, so it is identical in a screenshot on every run.

import { FIELD, PALETTE } from './config.js';
import { TAU, leafPath, mulberry32, pick, range } from './utils.js';

const random = mulberry32(0x9e3779b9);

/** Leaves hug the edges, leaving the middle of the garden clear for the fight. */
function growLeaf(side) {
  const size = range(random, 74, 208);
  const width = size * range(random, 0.3, 0.5);
  let x;
  let y;
  let angle;
  if (side === 'left') {
    x = range(random, -48, 96);
    y = range(random, 30, 690);
    angle = -Math.PI / 2 + range(random, -0.55, 0.55);
  } else if (side === 'right') {
    x = FIELD.width - range(random, -48, 96);
    y = range(random, 30, 690);
    angle = Math.PI / 2 + range(random, -0.55, 0.55);
  } else if (side === 'top') {
    x = range(random, 40, FIELD.width - 40);
    y = range(random, -44, 60);
    angle = Math.PI + range(random, -0.7, 0.7);
  } else {
    x = range(random, 40, FIELD.width - 40);
    y = FIELD.height - range(random, -40, 46);
    angle = range(random, -0.45, 0.45);
  }
  return {
    x,
    y,
    size,
    width,
    angle,
    shade: pick(random, [PALETTE.leafDeep, PALETTE.leaf, PALETTE.leaf, PALETTE.leafLit]),
    alpha: range(random, 0.45, 0.95),
    vein: range(random, 0.06, 0.18),
    layer: side === 'top' || side === 'bottom' ? 1 : 0,
  };
}

const leaves = [];
for (let index = 0; index < 15; index += 1) leaves.push(growLeaf('left'));
for (let index = 0; index < 15; index += 1) leaves.push(growLeaf('right'));
for (let index = 0; index < 8; index += 1) leaves.push(growLeaf('top'));
for (let index = 0; index < 7; index += 1) leaves.push(growLeaf('bottom'));
leaves.sort((a, b) => a.layer - b.layer || a.size - b.size);

/** Big, near-black fronds in the bottom corners: the frame through which the garden is seen. */
const frames = [
  { x: 38, y: 748, size: 238, width: 108, angle: -0.32 },
  { x: 6, y: 640, size: 188, width: 88, angle: -0.95 },
  { x: 1244, y: 752, size: 250, width: 112, angle: 0.36 },
  { x: 1276, y: 636, size: 196, width: 92, angle: 0.96 },
];

const vines = [];
for (let index = 0; index < 11; index += 1) {
  vines.push({
    x: range(random, 60, FIELD.width - 60),
    length: range(random, 74, 250),
    sway: range(random, 0.3, 0.8),
    phase: range(random, 0, TAU),
    leaves: Math.floor(range(random, 2, 6)),
  });
}

const spores = [];
for (let index = 0; index < 54; index += 1) {
  spores.push({
    x: range(random, 20, FIELD.width - 20),
    y: range(random, 30, FIELD.height - 20),
    radius: range(random, 0.8, 2.8),
    rise: range(random, 3, 13),
    drift: range(random, 6, 22),
    phase: range(random, 0, TAU),
    speed: range(random, 0.25, 0.9),
    tone: pick(random, [PALETTE.gold, PALETTE.tealPale, PALETTE.bone, PALETTE.goldPale]),
    alpha: range(random, 0.18, 0.62),
  });
}

const fireflies = [];
for (let index = 0; index < 18; index += 1) {
  fireflies.push({
    x: range(random, 120, FIELD.width - 120),
    y: range(random, 120, FIELD.height - 140),
    phase: range(random, 0, TAU),
    speed: range(random, 0.3, 0.8),
    radius: range(random, 1.2, 2.6),
  });
}

const tinyBlooms = [];
for (let index = 0; index < 14; index += 1) {
  const side = random() < 0.5;
  tinyBlooms.push({
    x: side ? range(random, 24, 210) : range(random, FIELD.width - 210, FIELD.width - 24),
    y: range(random, 160, 620),
    size: range(random, 3, 6.5),
    phase: range(random, 0, TAU),
  });
}

function drawLeaf(context, leaf, time) {
  const sway = Math.sin(time * 0.28 + leaf.x * 0.01) * 0.018;
  context.save();
  context.translate(leaf.x, leaf.y);
  context.rotate(leaf.angle + sway);
  context.globalAlpha = leaf.alpha;
  context.fillStyle = leaf.shade;
  leafPath(context, leaf.size, leaf.width);
  context.fill();
  // A single vein and a rim of lighter green give each silhouette a readable edge at small size.
  context.globalAlpha = leaf.alpha * 0.55;
  context.strokeStyle = PALETTE.leafEdge;
  context.lineWidth = 1.4;
  context.stroke();
  context.globalAlpha = leaf.vein;
  context.strokeStyle = PALETTE.bone;
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(0, -4);
  context.lineTo(0, -leaf.size * 0.92);
  context.stroke();
  context.restore();
}

function drawVine(context, vine, time) {
  const sway = Math.sin(time * 0.5 + vine.phase) * 12 * vine.sway;
  context.save();
  context.translate(vine.x, -10);
  context.strokeStyle = PALETTE.leafDeep;
  context.lineWidth = 3.2;
  context.beginPath();
  context.moveTo(0, 0);
  context.bezierCurveTo(sway * 0.2, vine.length * 0.35, sway, vine.length * 0.7, sway * 0.7, vine.length);
  context.stroke();
  for (let index = 0; index < vine.leaves; index += 1) {
    const t = (index + 1) / (vine.leaves + 1);
    const x = sway * Math.sin(t * Math.PI);
    const size = 14 + 12 * (1 - t);
    context.save();
    context.translate(x, vine.length * t);
    context.rotate(index % 2 === 0 ? 0.9 : -1.5);
    context.fillStyle = PALETTE.leaf;
    leafPath(context, size, size * 0.38);
    context.fill();
    context.restore();
  }
  context.restore();
}

function drawMoon(context, time, night) {
  const pulse = 0.5 + 0.5 * Math.sin(time * 0.15);
  const glow = context.createRadialGradient(176, 128, 8, 176, 128, 156);
  glow.addColorStop(0, `rgba(242, 232, 213, ${0.16 + night * 0.06})`);
  glow.addColorStop(0.4, 'rgba(242, 232, 213, 0.045)');
  glow.addColorStop(1, 'rgba(242, 232, 213, 0)');
  context.fillStyle = glow;
  context.fillRect(20, -30, 320, 320);
  context.globalAlpha = 0.13 + pulse * 0.02 + night * 0.05;
  context.fillStyle = PALETTE.bone;
  context.beginPath();
  context.arc(176, 128, 46, 0, TAU);
  context.fill();
  context.globalAlpha = 0.1;
  context.fillStyle = PALETTE.ink;
  context.beginPath();
  context.arc(190, 116, 9, 0, TAU);
  context.arc(158, 142, 5, 0, TAU);
  context.arc(184, 150, 3.5, 0, TAU);
  context.fill();
  context.globalAlpha = 1;
}

/** Paint the whole backdrop in field coordinates. `night` is 0 by day, 1 at a night bloom. */
export function drawBackground(context, time, night = 0) {
  const sky = context.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, '#070c09');
  sky.addColorStop(0.42, PALETTE.ink);
  sky.addColorStop(0.78, PALETTE.moss);
  sky.addColorStop(1, '#101d15');
  context.fillStyle = sky;
  context.fillRect(0, 0, FIELD.width, FIELD.height);

  // A quiet teal glow on one side and a bone one on the other break the flat field.
  const tealGlow = context.createRadialGradient(1050, 560, 20, 1050, 560, 460);
  tealGlow.addColorStop(0, 'rgba(42, 157, 143, 0.10)');
  tealGlow.addColorStop(1, 'rgba(42, 157, 143, 0)');
  context.fillStyle = tealGlow;
  context.fillRect(0, 0, FIELD.width, FIELD.height);

  drawMoon(context, time, night);

  for (let index = 0; index < vines.length; index += 1) drawVine(context, vines[index], time);

  // Far leaves first, then the big dark frames on top of them.
  for (let index = 0; index < leaves.length; index += 1) drawLeaf(context, leaves[index], time);

  for (let index = 0; index < tinyBlooms.length; index += 1) {
    const bloom = tinyBlooms[index];
    const pulse = 0.35 + 0.25 * Math.sin(time * 0.9 + bloom.phase);
    context.globalAlpha = pulse * 0.5;
    context.fillStyle = PALETTE.boneDim;
    for (let petal = 0; petal < 5; petal += 1) {
      const angle = (petal / 5) * TAU + bloom.phase;
      context.beginPath();
      context.ellipse(
        bloom.x + Math.cos(angle) * bloom.size,
        bloom.y + Math.sin(angle) * bloom.size,
        bloom.size * 0.8,
        bloom.size * 0.5,
        angle,
        0,
        TAU,
      );
      context.fill();
    }
    context.globalAlpha = 0.55;
    context.fillStyle = PALETTE.gold;
    context.beginPath();
    context.arc(bloom.x, bloom.y, bloom.size * 0.35, 0, TAU);
    context.fill();
  }
  context.globalAlpha = 1;

  for (let index = 0; index < spores.length; index += 1) {
    const spore = spores[index];
    const y = ((spore.y - time * spore.rise) % (FIELD.height + 40) + FIELD.height + 40) % (FIELD.height + 40);
    const x = spore.x + Math.sin(time * spore.speed + spore.phase) * spore.drift;
    const twinkle = 0.45 + 0.55 * Math.sin(time * 1.4 + spore.phase);
    context.globalAlpha = spore.alpha * twinkle;
    context.fillStyle = spore.tone;
    context.beginPath();
    context.arc(x, y, spore.radius, 0, TAU);
    context.fill();
    context.globalAlpha = spore.alpha * twinkle * 0.18;
    context.beginPath();
    context.arc(x, y, spore.radius * 3.4, 0, TAU);
    context.fill();
  }
  context.globalAlpha = 1;

  // The bloom's own light pool sits under everything the fight draws.
  const pool = context.createRadialGradient(FIELD.width / 2, 474, 30, FIELD.width / 2, 474, 360);
  pool.addColorStop(0, 'rgba(228, 87, 46, 0.15)');
  pool.addColorStop(0.45, 'rgba(228, 87, 46, 0.055)');
  pool.addColorStop(1, 'rgba(228, 87, 46, 0)');
  context.fillStyle = pool;
  context.fillRect(FIELD.width / 2 - 400, 74, 800, 760);

  if (night > 0.01) {
    context.globalAlpha = night * 0.34;
    context.fillStyle = '#0a2430';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.globalAlpha = 1;
    for (let index = 0; index < fireflies.length; index += 1) {
      const fly = fireflies[index];
      const x = fly.x + Math.sin(time * fly.speed + fly.phase) * 46;
      const y = fly.y + Math.cos(time * fly.speed * 0.7 + fly.phase) * 26;
      const glow = 0.35 + 0.65 * Math.max(0, Math.sin(time * 2.2 + fly.phase * 3));
      context.globalAlpha = glow * night;
      context.fillStyle = PALETTE.goldPale;
      context.beginPath();
      context.arc(x, y, fly.radius, 0, TAU);
      context.fill();
      context.globalAlpha = glow * night * 0.14;
      context.beginPath();
      context.arc(x, y, fly.radius * 7, 0, TAU);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  // Big foreground fronds frame the scene.
  for (let index = 0; index < frames.length; index += 1) {
    const frame = frames[index];
    context.save();
    context.translate(frame.x, frame.y);
    context.rotate(frame.angle + Math.sin(time * 0.22 + index) * 0.012);
    context.fillStyle = '#060a07';
    context.globalAlpha = 0.94;
    leafPath(context, frame.size, frame.width);
    context.fill();
    context.globalAlpha = 0.4;
    context.strokeStyle = PALETTE.leafLit;
    context.lineWidth = 1.2;
    context.stroke();
    context.restore();
  }
  context.globalAlpha = 1;
}

/** The last layer before the HUD: a soft vignette that keeps the eye on the bloom. */
export function drawVignette(context) {
  const vignette = context.createRadialGradient(
    FIELD.width / 2,
    FIELD.height * 0.53,
    190,
    FIELD.width / 2,
    FIELD.height * 0.53,
    760,
  );
  vignette.addColorStop(0, 'rgba(4, 7, 5, 0)');
  vignette.addColorStop(0.62, 'rgba(4, 7, 5, 0.16)');
  vignette.addColorStop(1, 'rgba(4, 7, 5, 0.66)');
  context.fillStyle = vignette;
  context.fillRect(0, 0, FIELD.width, FIELD.height);
}
