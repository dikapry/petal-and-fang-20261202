// The garden's pests. Every bug is a vector body with legs, antennae and a shadow, drawn thick
// enough to read when the contact sheet is shrunk. They creep from the screen's edges toward the
// maw; the closer one gets, the harder its red warning ring pulses.

import { BUG_TYPES, PALETTE } from './config.js';
import { TAU, clamp, pick, range } from './utils.js';

const SPECIES = {
  crawler: {
    body: [PALETTE.teal, PALETTE.violet, PALETTE.emerald, PALETTE.rust],
    shell: ['#7fd6c9', '#b8a4dd', '#8fd6a5', '#e08a63'],
  },
  armored: {
    body: [PALETTE.steel],
    shell: ['#c2c9a8'],
  },
  golden: {
    body: ['#b57b1f'],
    shell: [PALETTE.gold, PALETTE.goldPale],
  },
};

let nextId = 1;

export function resetBugIds() {
  nextId = 1;
}

/** A spawn point just beyond one of the four edges, with the inward heading already chosen. */
export function edgeSpawn(random) {
  const edge = Math.floor(random() * 4);
  if (edge === 0) return { x: range(random, 60, 1220), y: -30 };
  if (edge === 1) return { x: 1310, y: range(random, 40, 610) };
  if (edge === 2) return { x: range(random, 60, 1220), y: 750 };
  return { x: -30, y: range(random, 40, 610) };
}

export function createBug(type, spawn, wave, random) {
  const spec = BUG_TYPES[type];
  const speedScale = 1 + (wave - 1) * 0.055;
  const hueIndex = Math.floor(random() * SPECIES[type].body.length);
  return {
    id: nextId++,
    type,
    x: spawn.x,
    y: spawn.y,
    hp: spec.hp,
    maxHp: spec.hp,
    radius: spec.radius,
    speed: spec.speed * speedScale * range(random, 0.92, 1.08),
    sway: spec.sway * (1 + wave * 0.025),
    swayFreq: range(random, 1.8, 3.2) + (type === 'golden' ? 1.4 : 0),
    phase: range(random, 0, TAU),
    pattern: type === 'golden' ? 2 : wave < 2 ? 0 : Math.floor(random() * 3),
    body: SPECIES[type].body[hueIndex % SPECIES[type].body.length],
    shell: SPECIES[type].shell[hueIndex % SPECIES[type].shell.length],
    t: 0,
    heading: 0,
    flash: 0,
    cracked: false,
    dead: false,
    scale: range(random, 1.04, 1.16),
    trail: [],
    trailTimer: 0,
    danger: 0,
  };
}

/**
 * Crawl toward the maw. Returns 'bite' when the bug reaches the bloom; the caller removes it.
 * The weave is a lateral velocity, so a bug's path stays smooth and readable rather than jittery.
 */
export function updateBug(bug, dt, mouth, time) {
  bug.t += dt;
  bug.flash = Math.max(0, bug.flash - dt * 5);
  const dx = mouth.x - bug.x;
  const dy = mouth.y - bug.y;
  const dist = Math.hypot(dx, dy) || 1;
  const dirX = dx / dist;
  const dirY = dy / dist;
  const perpX = -dirY;
  const perpY = dirX;

  let lateral = 0;
  if (bug.pattern === 1) lateral = Math.sin(bug.t * bug.swayFreq + bug.phase) * 0.72;
  else if (bug.pattern === 2) lateral = Math.sin(bug.t * bug.swayFreq * 1.7 + bug.phase) * 1.05;
  else lateral = Math.sin(bug.t * 2.1 + bug.phase) * 0.16;

  const speed = bug.cracked ? bug.speed * 0.72 : bug.speed;
  bug.x += (dirX * speed + perpX * lateral * bug.sway) * dt;
  bug.y += (dirY * speed + perpY * lateral * bug.sway) * dt;
  bug.heading = Math.atan2(dirY * speed + perpY * lateral * bug.sway, dirX * speed + perpX * lateral * bug.sway);
  bug.danger = clamp(1 - (dist - 96) / 110, 0, 1);

  if (bug.type === 'golden') {
    bug.trailTimer -= dt;
    if (bug.trailTimer <= 0) {
      bug.trailTimer = 0.035;
      bug.trail.push({ x: bug.x, y: bug.y, life: 0.42 });
      if (bug.trail.length > 10) bug.trail.shift();
    }
    for (const point of bug.trail) point.life -= dt;
    bug.trail = bug.trail.filter((point) => point.life > 0);
  }

  if (dist <= 96) return 'bite';
  return null;
}

function drawShadow(context) {
  context.save();
  context.globalAlpha = 0.42;
  context.fillStyle = '#030503';
  context.beginPath();
  context.ellipse(5, 8, 18, 10, 0, 0, TAU);
  context.fill();
  context.restore();
}

function drawLegs(context, bug, time, spread) {
  context.strokeStyle = '#10150f';
  context.lineWidth = 3.4;
  context.lineCap = 'round';
  for (let side = -1; side <= 1; side += 2) {
    for (let index = 0; index < 3; index += 1) {
      const baseY = -8 + index * 8;
      const swing = Math.sin(time * 10 + bug.phase + index * 1.8 + (side > 0 ? 1.2 : 0)) * 3.4;
      const kneeX = side * (13 + spread);
      const kneeY = baseY - 5 + swing;
      const footX = side * (21 + spread * 1.35) + swing * 0.5;
      const footY = baseY + 5 + swing;
      context.beginPath();
      context.moveTo(side * 8, baseY);
      context.lineTo(kneeX, kneeY);
      context.lineTo(footX, footY);
      context.stroke();
    }
  }
}

function drawAntennae(context, bug, time) {
  const wiggle = Math.sin(time * 4 + bug.phase) * 1.6;
  context.strokeStyle = '#10150f';
  context.lineWidth = 2;
  context.lineCap = 'round';
  for (let side = -1; side <= 1; side += 2) {
    context.beginPath();
    context.moveTo(side * 5, -15);
    context.quadraticCurveTo(side * 14, -26, side * (17 + wiggle), -32);
    context.stroke();
    context.fillStyle = bug.type === 'golden' ? PALETTE.goldPale : PALETTE.boneDim;
    context.beginPath();
    context.arc(side * (17 + wiggle), -32, 2.3, 0, TAU);
    context.fill();
  }
}

function drawCrawler(context, bug, time) {
  // Abdomen.
  const body = context.createRadialGradient(-4, -7, 2, 0, 0, 22);
  body.addColorStop(0, bug.shell);
  body.addColorStop(0.58, bug.body);
  body.addColorStop(1, '#16241a');
  context.fillStyle = body;
  context.beginPath();
  context.ellipse(0, 0, 13.5, 18, 0, 0, TAU);
  context.fill();
  context.strokeStyle = 'rgba(6, 10, 8, 0.85)';
  context.lineWidth = 2.4;
  context.stroke();

  // Elytra seam and a pair of shine marks.
  context.strokeStyle = 'rgba(8, 12, 9, 0.65)';
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(0, -11);
  context.lineTo(0, 15);
  context.stroke();
  context.globalAlpha = 0.5;
  context.fillStyle = '#ffffff';
  context.beginPath();
  context.ellipse(-5, -8, 3.2, 5.2, -0.35, 0, TAU);
  context.fill();
  context.globalAlpha = 1;

  // Pronotum and head.
  context.fillStyle = '#101a12';
  context.beginPath();
  context.ellipse(0, -13, 9.5, 7, 0, 0, TAU);
  context.fill();
  context.fillStyle = '#1c2b20';
  context.beginPath();
  context.arc(0, -20, 7, 0, TAU);
  context.fill();
  context.fillStyle = PALETTE.bone;
  context.beginPath();
  context.arc(-3, -22, 1.8, 0, TAU);
  context.arc(3, -22, 1.8, 0, TAU);
  context.fill();
  context.fillStyle = PALETTE.danger;
  context.globalAlpha = 0.75;
  context.beginPath();
  context.arc(-3, -22, 0.8, 0, TAU);
  context.arc(3, -22, 0.8, 0, TAU);
  context.fill();
  context.globalAlpha = 1;
}

function drawArmored(context, bug, time) {
  context.fillStyle = bug.cracked ? '#5a654c' : '#73805c';
  context.beginPath();
  context.ellipse(0, 1, 18, 22, 0, 0, TAU);
  context.fill();
  context.strokeStyle = '#0b100b';
  context.lineWidth = 3;
  context.stroke();

  // Three overlapping bone plates.
  context.fillStyle = bug.shell;
  for (let index = 0; index < 3; index += 1) {
    const y = -13 + index * 11;
    context.beginPath();
    context.ellipse(0, y, 14.5 - index * 1.2, 7.5, 0, 0, TAU);
    context.fill();
    context.strokeStyle = 'rgba(20, 26, 18, 0.7)';
    context.lineWidth = 1.6;
    context.stroke();
  }
  // Rivets.
  context.fillStyle = '#39422f';
  for (let index = 0; index < 6; index += 1) {
    const side = index % 2 === 0 ? -1 : 1;
    const y = -10 + Math.floor(index / 2) * 11;
    context.beginPath();
    context.arc(side * 10, y, 1.6, 0, TAU);
    context.fill();
  }

  if (bug.cracked) {
    context.strokeStyle = '#1c0d08';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-2, -18);
    context.lineTo(3, -6);
    context.lineTo(-3, 3);
    context.lineTo(4, 15);
    context.stroke();
    context.strokeStyle = PALETTE.ember;
    context.lineWidth = 1.4;
    context.globalAlpha = 0.85;
    context.stroke();
    context.globalAlpha = 1;
  }

  // Head and eyes.
  context.fillStyle = '#2b3324';
  context.beginPath();
  context.arc(0, -22, 8, 0, TAU);
  context.fill();
  context.fillStyle = PALETTE.gold;
  context.beginPath();
  context.arc(-3.4, -24, 1.7, 0, TAU);
  context.arc(3.4, -24, 1.7, 0, TAU);
  context.fill();
}

function drawGolden(context, bug, time) {
  const shine = 0.5 + 0.5 * Math.sin(time * 7 + bug.phase);
  context.fillStyle = '#6e4a12';
  context.beginPath();
  context.ellipse(0, 0, 11.5, 18, 0, 0, TAU);
  context.fill();
  const body = context.createLinearGradient(-10, -16, 10, 16);
  body.addColorStop(0, PALETTE.goldPale);
  body.addColorStop(0.35, PALETTE.gold);
  body.addColorStop(0.72, '#c98a1e');
  body.addColorStop(1, '#7c4f0e');
  context.fillStyle = body;
  context.beginPath();
  context.ellipse(0, -1, 9.5, 16.5, 0, 0, TAU);
  context.fill();
  context.strokeStyle = '#3d2606';
  context.lineWidth = 2;
  context.stroke();

  // Pointed elytra and a hot highlight.
  context.fillStyle = '#6b460d';
  context.beginPath();
  context.moveTo(-9, -14);
  context.quadraticCurveTo(0, -24, 9, -14);
  context.lineTo(7, -9);
  context.quadraticCurveTo(0, -17, -7, -9);
  context.closePath();
  context.fill();
  context.globalAlpha = 0.9;
  context.fillStyle = '#fff3c4';
  context.beginPath();
  context.ellipse(-3.4, -6, 2.6, 6.4, -0.25, 0, TAU);
  context.fill();
  context.globalAlpha = 0.55 + shine * 0.45;
  context.strokeStyle = PALETTE.goldPale;
  context.lineWidth = 1.4;
  context.beginPath();
  context.moveTo(0, -12);
  context.lineTo(0, 12);
  context.stroke();
  context.globalAlpha = 1;

  context.fillStyle = '#3a2405';
  context.beginPath();
  context.arc(0, -19, 6.5, 0, TAU);
  context.fill();
  context.fillStyle = PALETTE.bone;
  context.beginPath();
  context.arc(-2.8, -20.5, 1.6, 0, TAU);
  context.arc(2.8, -20.5, 1.6, 0, TAU);
  context.fill();
}

/** The red pulse that tells the player a bug is about to reach the bloom. */
function drawDanger(context, bug, time) {
  if (bug.danger <= 0.02) return;
  const pulse = 0.5 + 0.5 * Math.sin(time * 12 + bug.phase);
  const radius = bug.radius + 12 + pulse * 5;
  context.save();
  context.globalAlpha = bug.danger * (0.32 + pulse * 0.32);
  context.strokeStyle = PALETTE.danger;
  context.lineWidth = 2.4;
  context.beginPath();
  context.arc(bug.x, bug.y, radius, 0, TAU);
  context.stroke();
  context.globalAlpha = bug.danger * 0.9;
  context.fillStyle = PALETTE.danger;
  const top = bug.y - radius - 13;
  context.beginPath();
  context.moveTo(bug.x, top - 8);
  context.lineTo(bug.x + 6, top + 2);
  context.lineTo(bug.x - 6, top + 2);
  context.closePath();
  context.fill();
  context.fillStyle = PALETTE.bone;
  context.fillRect(bug.x - 1, top - 6, 2, 5);
  context.restore();
}

export function drawBug(context, bug, time) {
  // A soft halo in the bug's own jewel tone separates it from the dark leaves.
  context.save();
  context.globalAlpha = bug.type === 'golden' ? 0.3 : 0.2;
  context.fillStyle = bug.type === 'golden' ? PALETTE.goldPale : bug.body;
  context.shadowBlur = 22;
  context.shadowColor = bug.type === 'golden' ? PALETTE.gold : bug.body;
  context.beginPath();
  context.arc(bug.x, bug.y, bug.radius * 1.15, 0, TAU);
  context.fill();
  context.restore();
  drawShadow(context);
  for (let index = 0; index < bug.trail.length; index += 1) {
    const point = bug.trail[index];
    context.globalAlpha = clamp(point.life / 0.42, 0, 1) * 0.35;
    context.fillStyle = PALETTE.gold;
    context.beginPath();
    context.arc(point.x, point.y, 2.6, 0, TAU);
    context.fill();
  }
  context.globalAlpha = 1;

  drawDanger(context, bug, time);

  context.save();
  context.translate(bug.x, bug.y);
  context.rotate(bug.heading + Math.PI / 2);
  context.scale(bug.scale, bug.scale);

  const spread = bug.type === 'armored' ? 4 : bug.type === 'golden' ? -2 : 0;
  drawLegs(context, bug, time, spread);
  drawAntennae(context, bug, time);

  if (bug.type === 'armored') drawArmored(context, bug, time);
  else if (bug.type === 'golden') drawGolden(context, bug, time);
  else drawCrawler(context, bug, time);

  if (bug.flash > 0) {
    context.globalAlpha = bug.flash * 0.85;
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.ellipse(0, 0, bug.radius * 1.15, bug.radius * 1.35, 0, 0, TAU);
    context.fill();
    context.globalAlpha = 1;
  }
  context.restore();
  context.globalAlpha = 1;
}

/** A palette for the caller when a hit bursts into shell and pollen. */
export function bugColors(bug) {
  return { body: bug.body, shell: bug.shell, golden: bug.type === 'golden' };
}

export { pick };
