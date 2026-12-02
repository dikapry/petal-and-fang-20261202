// Bees cross the garden on sine paths. They are never food: a snap that touches one costs a petal,
// so their black-and-amber silhouette has to be unmistakable at a glance. A pollen bee flies low
// and glows; let it reach the maw and the bloom is pollinated.

import { BEE, FLOWER, PALETTE } from './config.js';
import { TAU, clamp, range } from './utils.js';

export function createBee(random, wave) {
  const fromLeft = random() < 0.5;
  const pollen = random() < 0.46;
  const dir = fromLeft ? 1 : -1;
  const speed = BEE.speed * (1 + wave * 0.018) * range(random, 0.9, 1.15);
  const x = fromLeft ? -50 : 1330;
  const baseY = pollen ? FLOWER.mouthY + range(random, -8, 8) : range(random, 124, 372);
  const amp = pollen ? range(random, 8, 16) : range(random, 20, 48);
  const freq = pollen ? range(random, 1.7, 2.5) : range(random, 1.5, 2.9);
  const tCross = (FLOWER.x - x) / (dir * speed);
  return {
    x,
    y: baseY,
    baseY,
    dir,
    speed,
    amp,
    freq,
    phase: pollen ? -freq * tCross : range(random, 0, TAU),
    pollen,
    collected: false,
    leaving: false,
    t: range(random, 0, 10),
    heading: dir > 0 ? 0 : Math.PI,
    radius: BEE.radius,
    wing: range(random, 0, TAU),
  };
}

/** Move on the sine, or climb away after pollinating. Returns 'pollinate' once. */
export function updateBee(bee, dt, mouth) {
  bee.t += dt;
  if (bee.leaving) {
    bee.y -= 168 * dt;
    bee.x += bee.dir * bee.speed * 0.28 * dt;
    bee.heading = Math.atan2(-168, bee.dir * bee.speed * 0.28);
    return null;
  }

  bee.x += bee.dir * bee.speed * dt;
  const wobble = Math.sin(bee.t * bee.freq + bee.phase);
  bee.y = bee.baseY + wobble * bee.amp;
  const vy = Math.cos(bee.t * bee.freq + bee.phase) * bee.amp * bee.freq;
  bee.heading = Math.atan2(vy, bee.dir * bee.speed);

  if (!bee.collected) {
    const dist = Math.hypot(bee.x - mouth.x, bee.y - mouth.y);
    if (dist < BEE.touch) {
      bee.collected = true;
      bee.pollen = false;
      bee.leaving = true;
      return 'pollinate';
    }
  }
  return null;
}

export function beeOffscreen(bee) {
  return bee.x < -90 || bee.x > 1370 || bee.y < -100;
}

function drawWings(context, bee, time) {
  const flap = Math.sin(time * 34 + bee.wing);
  context.save();
  for (let side = -1; side <= 1; side += 2) {
    context.save();
    context.translate(0, side * 5);
    context.rotate(-0.45 * side);
    context.scale(1, 0.38 + Math.abs(flap) * 0.62);
    context.globalAlpha = 0.26;
    context.fillStyle = PALETTE.bone;
    context.beginPath();
    context.ellipse(-2, side * 8, 17, 9, 0.2 * side, 0, TAU);
    context.fill();
    context.globalAlpha = 0.38;
    context.strokeStyle = '#ffffff';
    context.lineWidth = 0.8;
    context.stroke();
    context.restore();
  }
  context.restore();
}

export function drawBee(context, bee, time) {
  if (bee.pollen) {
    const glow = context.createRadialGradient(bee.x, bee.y, 4, bee.x, bee.y, 46);
    glow.addColorStop(0, 'rgba(255, 183, 3, 0.35)');
    glow.addColorStop(0.55, 'rgba(255, 183, 3, 0.1)');
    glow.addColorStop(1, 'rgba(255, 183, 3, 0)');
    context.fillStyle = glow;
    context.fillRect(bee.x - 48, bee.y - 48, 96, 96);
    // A dotted pollen trail makes the friendly bee legible before it reaches the maw.
    for (let index = 0; index < 4; index += 1) {
      const t = time * 2.2 + index * 1.4 + bee.wing;
      context.globalAlpha = 0.22 + 0.18 * Math.sin(t);
      context.fillStyle = PALETTE.goldPale;
      context.beginPath();
      context.arc(
        bee.x - bee.dir * (20 + index * 11),
        bee.y + Math.sin(t) * 7 + index * 2,
        2.4 - index * 0.35,
        0,
        TAU,
      );
      context.fill();
    }
    context.globalAlpha = 1;
  }

  context.save();
  context.translate(bee.x, bee.y);
  context.rotate(bee.heading);
  context.scale(bee.dir < 0 ? -1 : 1, 1);
  context.scale(1.08, 1.08);

  drawWings(context, bee, time);

  // Shadow on the abdomen.
  context.globalAlpha = 0.35;
  context.fillStyle = '#000000';
  context.beginPath();
  context.ellipse(-2, 7, 18, 9, 0, 0, TAU);
  context.fill();
  context.globalAlpha = 1;

  // Abdomen with black bands.
  const abdomen = context.createLinearGradient(-20, -8, 2, 8);
  abdomen.addColorStop(0, PALETTE.amber);
  abdomen.addColorStop(0.55, '#ffc233');
  abdomen.addColorStop(1, '#c47c00');
  context.fillStyle = abdomen;
  context.beginPath();
  context.ellipse(-7, 0, 16, 10.5, 0, 0, TAU);
  context.fill();
  context.strokeStyle = '#1a1206';
  context.lineWidth = 2.6;
  context.stroke();

  context.save();
  context.beginPath();
  context.ellipse(-7, 0, 16, 10.5, 0, 0, TAU);
  context.clip();
  context.fillStyle = '#171310';
  for (let index = 0; index < 3; index += 1) {
    context.fillRect(-19 + index * 7.5, -11, 3.4, 22);
  }
  context.restore();

  // Fuzzy thorax and head.
  context.fillStyle = '#241d14';
  context.beginPath();
  context.arc(8, 0, 9.5, 0, TAU);
  context.fill();
  context.fillStyle = '#0e0c09';
  context.beginPath();
  context.arc(17, -0.5, 7, 0, TAU);
  context.fill();
  // Eye and antenna.
  context.fillStyle = PALETTE.bone;
  context.beginPath();
  context.arc(20, -2, 2.2, 0, TAU);
  context.fill();
  context.fillStyle = '#000000';
  context.beginPath();
  context.arc(20.8, -2, 1.1, 0, TAU);
  context.fill();
  context.strokeStyle = '#0e0c09';
  context.lineWidth = 1.6;
  context.beginPath();
  context.moveTo(21, -5);
  context.quadraticCurveTo(28, -10, 30, -14);
  context.stroke();
  context.fillStyle = PALETTE.gold;
  context.beginPath();
  context.arc(30, -14, 1.7, 0, TAU);
  context.fill();

  // Stinger.
  context.fillStyle = '#1a1206';
  context.beginPath();
  context.moveTo(-22, 0);
  context.lineTo(-29, 1.5);
  context.lineTo(-22, 4);
  context.closePath();
  context.fill();

  // Little pollen baskets.
  if (bee.pollen) {
    context.fillStyle = PALETTE.goldPale;
    context.beginPath();
    context.arc(-6, 9, 3.2, 0, TAU);
    context.arc(-13, 7, 2.5, 0, TAU);
    context.fill();
  }
  context.restore();
  context.globalAlpha = 1;
}

/** A frozen bee for the title screen, flying in place. */
export function poseBee(bee, x, y, angle) {
  bee.x = x;
  bee.y = y;
  bee.heading = angle;
  bee.t = 0;
  return bee;
}

export { clamp };
