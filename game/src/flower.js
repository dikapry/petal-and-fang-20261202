// The bloom itself: a terracotta pot, a dark stem and six ivory petals around an ember maw. It is
// the player. Damage removes petals in opposite pairs (two per petal of life); game over wilts it.

import { FIELD, FLOWER, PALETTE, PETAL_COUNT } from './config.js';
import { TAU, clamp, damp, petalPath, range } from './utils.js';

/** The order petals fall in: opposite pairs, so the bloom stays symmetrical as it is hurt. */
const FALL_ORDER = [0, 3, 1, 4, 2, 5];

/** Where each petal points, clockwise from the top. */
const PETAL_ANGLES = [-Math.PI / 2, -Math.PI / 6, Math.PI / 6, Math.PI / 2, (5 * Math.PI) / 6, (7 * Math.PI) / 6];

function drawStem(context, time, wither) {
  const sway = Math.sin(time * 0.9) * 3.2;
  const bend = wither * 26;
  context.save();
  context.translate(FLOWER.x, FLOWER.potTop - 2);
  context.strokeStyle = PALETTE.stem;
  context.lineWidth = 17;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(0, 10);
  context.bezierCurveTo(-8, -52, sway - 4 + bend, -110, sway + bend, -170);
  context.stroke();
  context.strokeStyle = PALETTE.stemLit;
  context.lineWidth = 5;
  context.globalAlpha = 0.55;
  context.beginPath();
  context.moveTo(-4, 6);
  context.bezierCurveTo(-12, -52, sway - 8 + bend, -108, sway - 5 + bend, -166);
  context.stroke();
  context.globalAlpha = 1;

  // Two stem leaves, one either side, each with a lit vein.
  const leaves = [
    { y: -58, side: -1, size: 64, angle: -0.95 },
    { y: -112, side: 1, size: 52, angle: 0.82 },
    { y: -142, side: -1, size: 38, angle: -1.1 },
  ];
  for (const leaf of leaves) {
    context.save();
    context.translate(sway * 0.45, leaf.y);
    context.rotate(leaf.angle + Math.sin(time * 1.3 + leaf.y) * 0.04 - wither * 0.5 * leaf.side);
    context.fillStyle = PALETTE.stem;
    context.beginPath();
    context.moveTo(0, 0);
    context.bezierCurveTo(leaf.size * 0.7 * leaf.side, -leaf.size * 0.24, leaf.size * 0.9 * leaf.side, -leaf.size * 0.66, 0, -leaf.size);
    context.bezierCurveTo(-leaf.size * 0.36 * leaf.side, -leaf.size * 0.6, -leaf.size * 0.28 * leaf.side, -leaf.size * 0.2, 0, 0);
    context.closePath();
    context.fill();
    context.strokeStyle = PALETTE.stemLit;
    context.globalAlpha = 0.45;
    context.lineWidth = 1.4;
    context.beginPath();
    context.moveTo(0, -3);
    context.lineTo(leaf.size * 0.14 * leaf.side, -leaf.size * 0.82);
    context.stroke();
    context.restore();
  }
  context.restore();
}

function drawPot(context, time) {
  const x = FLOWER.x;
  const top = FLOWER.potTop;
  const base = FLOWER.potBase;

  context.save();
  context.globalAlpha = 0.5;
  context.fillStyle = '#040704';
  context.beginPath();
  context.ellipse(x, base + 10, 122, 20, 0, 0, TAU);
  context.fill();
  context.restore();

  // Body: a slightly rounded trapezoid, lit from the left.
  const body = context.createLinearGradient(x - 100, top, x + 100, base);
  body.addColorStop(0, PALETTE.potDark);
  body.addColorStop(0.32, PALETTE.pot);
  body.addColorStop(0.72, '#5b2a20');
  body.addColorStop(1, PALETTE.potDark);
  context.fillStyle = body;
  context.beginPath();
  context.moveTo(x - 94, top + 4);
  context.bezierCurveTo(x - 100, top + 44, x - 78, base - 26, x - 64, base);
  context.quadraticCurveTo(x, base + 10, x + 64, base);
  context.bezierCurveTo(x + 78, base - 26, x + 100, top + 44, x + 94, top + 4);
  context.closePath();
  context.fill();

  // A mossy band and two etched lines make the pot read as a garden object, not a rectangle.
  context.globalAlpha = 0.32;
  context.strokeStyle = PALETTE.teal;
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(x - 88, top + 42);
  context.quadraticCurveTo(x, top + 56, x + 88, top + 42);
  context.stroke();
  context.globalAlpha = 0.22;
  context.strokeStyle = PALETTE.bone;
  context.lineWidth = 1.4;
  context.beginPath();
  context.moveTo(x - 74, top + 66);
  context.quadraticCurveTo(x, top + 78, x + 74, top + 66);
  context.stroke();
  context.globalAlpha = 1;

  // Moss patches.
  context.fillStyle = PALETTE.leafLit;
  context.globalAlpha = 0.5;
  for (let index = 0; index < 7; index += 1) {
    const mx = x - 70 + ((index * 53) % 140);
    const my = top + 52 + ((index * 31) % 44);
    context.beginPath();
    context.ellipse(mx, my, 7 + (index % 3) * 3, 3.5, 0.3, 0, TAU);
    context.fill();
  }
  context.globalAlpha = 1;

  // Rim.
  const rim = context.createLinearGradient(x - 110, top - 16, x + 110, top + 16);
  rim.addColorStop(0, PALETTE.potLit);
  rim.addColorStop(0.5, PALETTE.pot);
  rim.addColorStop(1, PALETTE.potDark);
  context.fillStyle = rim;
  context.beginPath();
  context.ellipse(x, top, 108, 18, 0, 0, TAU);
  context.fill();
  context.strokeStyle = PALETTE.potDark;
  context.lineWidth = 4;
  context.stroke();

  // Soil.
  const soil = context.createRadialGradient(x - 18, top - 5, 4, x, top, 96);
  soil.addColorStop(0, '#33231a');
  soil.addColorStop(1, PALETTE.soil);
  context.fillStyle = soil;
  context.beginPath();
  context.ellipse(x, top - 2, 94, 12, 0, 0, TAU);
  context.fill();

  // A few sprouts and a mushroom at the soil's edge.
  context.strokeStyle = PALETTE.stemLit;
  context.lineWidth = 2;
  for (let index = 0; index < 5; index += 1) {
    const sx = x - 66 + index * 30 + Math.sin(time * 0.8 + index) * 1.5;
    context.beginPath();
    context.moveTo(sx, top - 4);
    context.quadraticCurveTo(sx + 4, top - 16, sx + 10, top - 20 - (index % 3) * 4);
    context.stroke();
  }
  context.fillStyle = PALETTE.ember;
  context.globalAlpha = 0.8;
  context.beginPath();
  context.ellipse(x + 58, top - 8, 9, 5, 0.1, Math.PI, TAU);
  context.fill();
  context.globalAlpha = 1;
  context.strokeStyle = PALETTE.boneDim;
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(x + 58, top - 8);
  context.lineTo(x + 58, top - 1);
  context.stroke();
  context.restore();
}

function drawMaw(context, time, hurt, wither) {
  const radiusX = 39 - wither * 8;
  const radiusY = 31 - wither * 9;
  const pulse = 1 + Math.sin(time * 2.2) * 0.025;

  context.save();
  context.scale(pulse, 1 / pulse);

  // The ember rim: the flower's one warm light.
  const rim = context.createRadialGradient(0, 0, radiusX * 0.55, 0, 0, radiusX * 1.28);
  rim.addColorStop(0, PALETTE.ember);
  rim.addColorStop(0.55, '#b53d22');
  rim.addColorStop(1, 'rgba(120, 36, 20, 0)');
  context.fillStyle = rim;
  context.beginPath();
  context.arc(0, 0, radiusX * 1.28, 0, TAU);
  context.fill();

  // Throat.
  const throat = context.createRadialGradient(0, -4, 2, 0, 0, radiusX);
  throat.addColorStop(0, '#2a0c08');
  throat.addColorStop(0.55, '#160705');
  throat.addColorStop(1, PALETTE.ink);
  context.fillStyle = throat;
  context.beginPath();
  context.ellipse(0, 0, radiusX, radiusY, 0, 0, TAU);
  context.fill();

  // Bone teeth around the rim, pointing inward.
  context.fillStyle = PALETTE.bone;
  for (let index = 0; index < 11; index += 1) {
    const angle = (index / 11) * TAU + 0.12;
    const outerX = Math.cos(angle) * radiusX * 0.94;
    const outerY = Math.sin(angle) * radiusY * 0.94;
    const innerX = Math.cos(angle) * radiusX * 0.62;
    const innerY = Math.sin(angle) * radiusY * 0.62;
    const span = 0.11;
    context.globalAlpha = 0.9 - wither * 0.4;
    context.beginPath();
    context.moveTo(Math.cos(angle - span) * radiusX * 0.92, Math.sin(angle - span) * radiusY * 0.92);
    context.lineTo(innerX, innerY);
    context.lineTo(Math.cos(angle + span) * radiusX * 0.92, Math.sin(angle + span) * radiusY * 0.92);
    context.closePath();
    context.fill();
  }
  context.globalAlpha = 1;

  // A hairline crack when the bloom is hurt.
  if (hurt > 0.05) {
    context.globalAlpha = hurt * 0.9;
    context.strokeStyle = PALETTE.danger;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-radiusX * 0.5, -radiusY * 0.2);
    context.lineTo(-radiusX * 0.2, radiusY * 0.12);
    context.lineTo(-radiusX * 0.3, radiusY * 0.5);
    context.stroke();
  }
  context.restore();
  context.globalAlpha = 1;
}

export function createFlower() {
  const state = {
    petalsLost: 0,
    hurt: 0,
    wither: 0,
    witherTarget: 0,
    bob: 0,
  };

  function reset() {
    state.petalsLost = 0;
    state.hurt = 0;
    state.wither = 0;
    state.witherTarget = 0;
  }

  function damage() {
    state.petalsLost = Math.min(PETAL_COUNT, state.petalsLost + 2);
    state.hurt = 1;
  }

  function setWither(on) {
    state.witherTarget = on ? 1 : 0;
  }

  function update(dt, time) {
    state.hurt = Math.max(0, state.hurt - dt * 2.4);
    state.wither = damp(state.wither, state.witherTarget, 3.2, dt);
    state.bob = Math.sin(time * 1.15) * 2.6 + Math.sin(time * 2.7) * 0.8;
  }

  /** The exact point a tongue leaves from: the centre of the maw. */
  function mouth() {
    return { x: FLOWER.x, y: FLOWER.mouthY + state.bob * 0.6 };
  }

  function draw(context, time, options = {}) {
    const dim = options.dim ?? 0;
    const silhouette = options.silhouette ?? false;
    const wither = state.wither;
    drawStem(context, time, wither);
    drawPot(context, time);

    context.save();
    // The head sways around the top of the stem, and droops when the garden sleeps.
    context.translate(FLOWER.x, FLOWER.y + state.bob);
    const sway = Math.sin(time * 0.85) * 0.022 + Math.sin(time * 1.9) * 0.006;
    context.rotate(sway + wither * 0.42);

    const petals = [];
    for (let index = 0; index < PETAL_COUNT; index += 1) {
      const fallIndex = FALL_ORDER.indexOf(index);
      const lost = fallIndex < state.petalsLost;
      petals.push({ index, angle: PETAL_ANGLES[index], lost, back: index % 2 === 1 });
    }

    for (const petal of petals) {
      if (petal.lost) continue;
      const flutter = Math.sin(time * 1.6 + petal.index * 1.7) * 0.028;
      const droop = wither * (0.55 + (petal.index % 3) * 0.16);
      const length = 108 * (1 - wither * 0.34);
      const width = 47 * (1 - wither * 0.22);
      context.save();
      context.rotate(petal.angle + flutter + droop * (petal.angle > 0 ? 1 : 0.7));
      const shade = petal.back ? PALETTE.boneDim : PALETTE.bone;
      const gradient = context.createLinearGradient(0, 0, 0, -length);
      gradient.addColorStop(0, shade);
      gradient.addColorStop(0.62, petal.back ? '#ded2b9' : PALETTE.bone);
      gradient.addColorStop(1, wither > 0.4 ? PALETTE.boneDeep : '#fff9ec');
      context.fillStyle = gradient;
      petalPath(context, length, width);
      context.fill();
      context.strokeStyle = 'rgba(11, 15, 12, 0.55)';
      context.lineWidth = 2.4;
      context.stroke();
      // Ember stain at the petal's base and a faint centre vein.
      context.globalAlpha = 0.26 + dim * 0.1;
      context.fillStyle = PALETTE.ember;
      context.beginPath();
      context.ellipse(0, -length * 0.16, width * 0.22, length * 0.14, 0, 0, TAU);
      context.fill();
      context.globalAlpha = 0.2;
      context.strokeStyle = PALETTE.boneDeep;
      context.lineWidth = 1.3;
      context.beginPath();
      context.moveTo(0, -length * 0.12);
      context.lineTo(0, -length * 0.84);
      context.stroke();
      context.globalAlpha = 1;
      context.restore();
    }

    // Inner shadow behind the maw so the centre sits inside the bloom.
    const inner = context.createRadialGradient(0, 0, 8, 0, 0, 76);
    inner.addColorStop(0, 'rgba(20, 6, 3, 0.7)');
    inner.addColorStop(0.7, 'rgba(40, 12, 6, 0.22)');
    inner.addColorStop(1, 'rgba(40, 12, 6, 0)');
    context.fillStyle = inner;
    context.beginPath();
    context.arc(0, 0, 78, 0, TAU);
    context.fill();

    if (silhouette) {
      context.fillStyle = '#0a140d';
      context.beginPath();
      context.arc(0, 0, 78, 0, TAU);
      context.fill();
      context.strokeStyle = 'rgba(242, 232, 213, 0.14)';
      context.lineWidth = 2;
      context.stroke();
    } else {
      drawMaw(context, time, state.hurt, wither);
    }
    context.restore();

    if (dim > 0) {
      context.save();
      context.globalAlpha = dim;
      context.fillStyle = PALETTE.ink;
      context.beginPath();
      context.arc(FLOWER.x, FLOWER.y, 150, 0, TAU);
      context.fill();
      context.restore();
    }
  }

  return {
    state,
    reset,
    damage,
    setWither,
    update,
    mouth,
    draw,
  };
}
