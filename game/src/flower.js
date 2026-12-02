// flower.js — the bloom the player is: a bone-white carnivore on a dark stem, its maw the point
// every bug crawls toward. It owns the petals left, the sway, the wound flash and the wilt.

import { FLOWER, FONT_SERIF, PALETTE } from './config.js';
import { TAU, clamp, damp, easeOutCubic, lerp, mix, petalPath, rgba } from './utils.js';

const PETAL_COUNT = FLOWER.petals;

export function createFlower() {
  const state = {
    petalsLost: 0,
    wither: 0,
    witherTarget: 0,
    hurt: 0,
    jaw: 0,
    jawTarget: 0,
    sway: 0,
    bloom: 0,
    glow: 0,
  };

  let time = 0;

  function center() {
    return { x: FLOWER.x + Math.sin(state.sway) * 16, y: FLOWER.mouthY + 26 };
  }

  /** The point a bug bites and the tongue leaves from: the maw's own mouth. */
  function mouth() {
    const c = center();
    return { x: c.x, y: c.y - 10 };
  }

  function reset() {
    state.petalsLost = 0;
    state.wither = 0;
    state.witherTarget = 0;
    state.hurt = 0;
    state.jaw = 0;
    state.jawTarget = 0;
    state.glow = 0;
  }

  function damage() {
    state.petalsLost = Math.min(PETAL_COUNT - 1, state.petalsLost + 1);
    state.hurt = 1;
    state.jaw = 1;
    state.jawTarget = 0;
    state.glow = 1;
  }

  function setWither(on) {
    state.witherTarget = on ? 1 : 0;
  }

  function openJaw(amount) {
    state.jawTarget = clamp(amount, 0, 1);
  }

  function update(dt, clock) {
    time = clock;
    state.sway = Math.sin(time * 0.62) * 0.055 + Math.sin(time * 0.23 + 1.7) * 0.02;
    state.bloom = 1 + Math.sin(time * 1.35) * 0.014;
    state.jaw = damp(state.jaw, state.jawTarget, 18, dt);
    state.jawTarget = damp(state.jawTarget, 0, 5.5, dt);
    state.hurt = Math.max(0, state.hurt - dt * 2.4);
    state.glow = Math.max(0, state.glow - dt * 2.2);
    state.wither = damp(state.wither, state.witherTarget, 2.2, dt);
  }

  return { state, mouth, center, reset, damage, setWither, openJaw, update };
}

/** Two dark leaves off the stem, drawn behind the bloom. */
function drawStem(context, state, time) {
  const sway = Math.sin(state.sway) * 16;
  const breathe = state.bloom;
  const baseX = FLOWER.x + sway * 0.2;
  const baseY = FLOWER.stemY;
  const topX = FLOWER.x + sway;
  const topY = FLOWER.mouthY + 54;

  context.save();
  context.lineCap = 'round';

  // Stem: a moss column that tapers into the bloom.
  const stem = context.createLinearGradient(baseX - 18, baseY, baseX + 18, topY);
  stem.addColorStop(0, '#101c14');
  stem.addColorStop(0.55, PALETTE.leaf);
  stem.addColorStop(1, PALETTE.leafLit);
  context.strokeStyle = stem;
  context.lineWidth = 26;
  context.beginPath();
  context.moveTo(baseX, baseY);
  context.bezierCurveTo(baseX - 6, baseY - 70, topX + 10, topY + 96, topX, topY);
  context.stroke();
  context.lineWidth = 9;
  context.strokeStyle = rgba(PALETTE.leafLit, 0.55);
  context.beginPath();
  context.moveTo(baseX - 5, baseY);
  context.bezierCurveTo(baseX - 11, baseY - 70, topX + 3, topY + 96, topX - 5, topY);
  context.stroke();

  // Two leaves, one either side, with a pale midrib.
  const leaves = [
    { at: 0.34, side: -1, size: 150 },
    { at: 0.62, side: 1, size: 122 },
  ];
  for (const leaf of leaves) {
    const px = lerp(baseX, topX, leaf.at) + leaf.side * 12;
    const py = lerp(baseY, topY, leaf.at);
    const droop = Math.sin(time * 0.9 + leaf.at * 4) * 0.05;
    context.save();
    context.translate(px, py);
    context.rotate(leaf.side < 0 ? Math.PI * 0.86 + droop : -Math.PI * 0.12 - droop);
    const gradient = context.createLinearGradient(0, -20, leaf.size, 20);
    gradient.addColorStop(0, '#14241a');
    gradient.addColorStop(1, '#2a4630');
    context.fillStyle = gradient;
    petalPath(context, leaf.size, 34, 0.7);
    context.fill();
    context.strokeStyle = rgba('#4d7d55', 0.5);
    context.lineWidth = 2;
    context.stroke();
    context.beginPath();
    context.moveTo(6, 0);
    context.quadraticCurveTo(leaf.size * 0.6, -4, leaf.size * 0.94, 0);
    context.strokeStyle = rgba('#6f9d6a', 0.35);
    context.stroke();
    context.restore();
  }
  context.restore();
}

/** The petals, from the outermost back pair to the front, each with an ember vein. */
function drawPetals(context, flower, time) {
  const { state } = flower;
  const c = flower.center();
  const wither = state.wither;
  const alive = PETAL_COUNT - state.petalsLost;

  for (let index = 0; index < alive; index += 1) {
    const angle = (index / PETAL_COUNT) * TAU - Math.PI / 2 + state.sway * 0.9;
    const layer = index % 2 === 0 ? 0 : 1;
    const length = (layer === 0 ? 162 : 126) * (1 - wither * 0.24);
    const width = (layer === 0 ? 50 : 42) * (1 - wither * 0.3);
    const droop = wither * 0.5 + Math.sin(time * 0.7 + index) * 0.012;

    context.save();
    context.translate(c.x, c.y + 6 + wither * 16);
    context.rotate(angle + droop * (index % 2 === 0 ? 1 : -0.7));

    const gradient = context.createLinearGradient(26, 0, length, 0);
    gradient.addColorStop(0, mix(PALETTE.boneDeep, '#b9a887', wither * 0.8));
    gradient.addColorStop(0.55, mix(PALETTE.bone, '#cdbf9f', wither * 0.75));
    gradient.addColorStop(1, mix('#fbf4e6', '#8f8268', wither * 0.9));
    context.fillStyle = gradient;
    petalPath(context, length, width, layer === 0 ? 0.45 : 0.6);
    context.fill();

    context.strokeStyle = rgba('#5b4b34', 0.5 + wither * 0.25);
    context.lineWidth = 2;
    context.stroke();

    // The vein: a thin ember line that catches the light and keeps the petal from reading flat.
    context.beginPath();
    context.moveTo(10, 0);
    context.quadraticCurveTo(length * 0.55, width * 0.1, length * 0.93, 0);
    context.strokeStyle = rgba(wither > 0.4 ? '#7a5a3a' : PALETTE.ember, 0.3 - wither * 0.15);
    context.lineWidth = 2.2;
    context.stroke();
    context.restore();
  }
}

/** The maw: a dark throat ringed with bone teeth, an ember core, and a jaw that opens on a snap. */
function drawMaw(context, flower, time) {
  const c = flower.center();
  const { state } = flower;
  const radius = 60 * (1 + state.jaw * 0.16);
  const open = state.jaw;

  context.save();
  context.translate(c.x, c.y + 2);

  // Outer bloom shadow keeps the maw from floating.
  const halo = context.createRadialGradient(0, 0, radius * 0.4, 0, 0, radius * 1.9);
  halo.addColorStop(0, rgba(PALETTE.ember, 0.22 + state.glow * 0.3));
  halo.addColorStop(1, rgba(PALETTE.ember, 0));
  context.fillStyle = halo;
  context.beginPath();
  context.arc(0, 0, radius * 1.9, 0, TAU);
  context.fill();

  // Throat.
  const throat = context.createRadialGradient(0, -6, 4, 0, 0, radius);
  throat.addColorStop(0, '#1b0705');
  throat.addColorStop(0.62, '#3d100c');
  throat.addColorStop(1, '#611e12');
  context.fillStyle = throat;
  context.beginPath();
  context.ellipse(0, 0, radius, radius * (0.94 + open * 0.1), 0, 0, TAU);
  context.fill();

  // Ember core, deep in the throat.
  const core = context.createRadialGradient(0, 4, 2, 0, 4, radius * 0.6);
  core.addColorStop(0, rgba(PALETTE.goldPale, 0.95));
  core.addColorStop(0.35, rgba(PALETTE.ember, 0.75));
  core.addColorStop(1, rgba(PALETTE.ember, 0));
  context.fillStyle = core;
  context.beginPath();
  context.arc(0, 4, radius * 0.62, 0, TAU);
  context.fill();

  // Teeth: bone wedges around the rim, longer at the sides, meeting in the middle.
  const teeth = 14;
  for (let index = 0; index < teeth; index += 1) {
    const a = (index / teeth) * TAU + Math.PI / teeth + Math.sin(time * 0.6 + index) * 0.01;
    const long = 1 + Math.abs(Math.cos(a)) * 0.5 + open * 0.55;
    context.save();
    context.rotate(a);
    context.beginPath();
    context.moveTo(radius - 1, -6.4);
    context.lineTo(radius + 15 * long, 0);
    context.lineTo(radius - 1, 6.4);
    context.closePath();
    const tooth = context.createLinearGradient(radius, 0, radius + 15 * long, 0);
    tooth.addColorStop(0, '#efe4cd');
    tooth.addColorStop(1, '#b7a98c');
    context.fillStyle = tooth;
    context.fill();
    context.restore();
  }

  // Rim highlight, so the maw reads as a ring even when the screenshot is small.
  context.beginPath();
  context.arc(0, 0, radius + 1, 0, TAU);
  context.strokeStyle = rgba('#f6ecd8', 0.55);
  context.lineWidth = 3;
  context.stroke();

  // The wound flash, and a warning ring while the bloom is one petal from sleep.
  if (state.hurt > 0) {
    context.globalAlpha = state.hurt * 0.6;
    context.fillStyle = '#ffd9cf';
    context.beginPath();
    context.arc(0, 0, radius * 1.35, 0, TAU);
    context.fill();
    context.globalAlpha = 1;
  }

  context.restore();
}

/** Draws the whole plant: stem, leaves, petals, maw, and the sleep-wilt dimming. */
export function drawFlower(context, flower, time) {
  const { state } = flower;
  context.save();
  if (state.wither > 0.01) context.globalAlpha = 1 - state.wither * 0.22;
  drawStem(context, state, time);
  drawPetals(context, flower, time);
  drawMaw(context, flower, time);
  if (state.wither > 0.01) {
    context.globalAlpha = 1;
    const c = flower.center();
    context.fillStyle = rgba('#050b07', state.wither * 0.45);
    context.beginPath();
    context.ellipse(c.x, c.y, 190, 150, 0, 0, TAU);
    context.fill();
  }
  context.restore();
}

/** The sleeping flower on the game-over card: closed, pale, and pointed at the floor. */
export function drawWiltedFlower(context, x, y, progress) {
  const droop = easeOutCubic(clamp(progress, 0, 1));
  context.save();
  context.translate(x, y);
  context.rotate(0.16 * droop);
  context.strokeStyle = '#243528';
  context.lineWidth = 16;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(0, 150);
  context.quadraticCurveTo(-8, 80, 0, 20);
  context.stroke();

  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * TAU + 0.4 + droop * 0.5;
    context.save();
    context.rotate(angle);
    context.translate(0, 0);
    const length = 74 - droop * 22;
    const gradient = context.createLinearGradient(0, 0, length, 0);
    gradient.addColorStop(0, '#c9bda3');
    gradient.addColorStop(1, '#8d8067');
    context.fillStyle = gradient;
    petalPath(context, length, 30, 0.4);
    context.fill();
    context.strokeStyle = rgba('#4a3f2d', 0.6);
    context.lineWidth = 2;
    context.stroke();
    context.restore();
  }
  context.fillStyle = '#2a0d09';
  context.beginPath();
  context.arc(0, 0, 26, 0, TAU);
  context.fill();
  context.fillStyle = rgba(PALETTE.ember, 0.35 * (1 - droop));
  context.beginPath();
  context.arc(0, 0, 12, 0, TAU);
  context.fill();
  context.restore();
}

export { FONT_SERIF };
