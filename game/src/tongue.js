// tongue.js — the snap. A tapered vine that shoots toward the aim, catches whatever its bulb
// sweeps, and hauls it back. The sweep is a segment, so a fast bug cannot slip between frames.

import { PALETTE, TONGUE } from './config.js';
import { TAU, clamp, distance, rgba } from './utils.js';

const IDLE = 'idle';
const EXTEND = 'extend';
const RETRACT = 'retract';

export function createTongue() {
  const state = {
    phase: IDLE,
    angle: -Math.PI / 2,
    length: 0,
    reach: 0,
    cooldown: 0,
    wobble: 0,
    taut: 0.4,
    aimX: 640,
    aimY: 180,
    tipX: 0,
    tipY: 0,
    prevX: 0,
    prevY: 0,
    struck: new Set(),
    lastCatch: 0,
  };

  let clock = 0;

  function tipOf(mouth) {
    const reach = state.length;
    const sway = Math.sin(clock * 16) * 3.2 * clamp(reach / 120, 0, 1) * (state.phase === EXTEND ? 1 : 0.4);
    const nx = Math.cos(state.angle);
    const ny = Math.sin(state.angle);
    return {
      x: mouth.x + nx * reach - ny * sway,
      y: mouth.y + ny * reach + nx * sway + Math.sin(state.angle) * 0,
    };
  }

  function setAim(mouth, x, y) {
    const dx = x - mouth.x;
    const dy = y - mouth.y;
    state.aimX = x;
    state.aimY = y;
    if (Math.hypot(dx, dy) > 6) state.angle = Math.atan2(dy, dx);
    if (state.phase === IDLE) {
      const tip = tipOf(mouth);
      state.prevX = tip.x;
      state.prevY = tip.y;
      state.tipX = tip.x;
      state.tipY = tip.y;
    }
  }

  /** Fires if the tongue is home and off cooldown. Returns whether it launched. */
  function snap(mouth) {
    if (state.phase !== IDLE || state.cooldown > 0) return false;
    state.phase = EXTEND;
    state.length = 0;
    state.struck.clear();
    state.wobble = 1;
    // A short reach for a near bug and a long one for a far bug: the tongue is quick when the
    // threat is close, which is exactly when speed matters.
    const wanted = Math.hypot(state.aimX - mouth.x, state.aimY - mouth.y) + 34;
    state.reach = clamp(wanted, 120, TONGUE.maxLength);
    const tip = tipOf(mouth);
    state.prevX = mouth.x;
    state.prevY = mouth.y;
    state.tipX = tip.x;
    state.tipY = tip.y;
    return true;
  }

  function update(dt, mouth) {
    clock += dt;
    state.cooldown = Math.max(0, state.cooldown - dt);
    state.wobble = Math.max(0, state.wobble - dt * 3.4);
    state.prevX = state.tipX;
    state.prevY = state.tipY;

    if (state.phase === EXTEND) {
      state.length += TONGUE.outSpeed * dt;
      if (state.length >= state.reach) {
        state.length = state.reach;
        state.phase = RETRACT;
      }
    } else if (state.phase === RETRACT) {
      state.length -= TONGUE.backSpeed * dt;
      if (state.length <= 0) {
        state.length = 0;
        state.phase = IDLE;
        state.cooldown = TONGUE.cooldown;
      }
    }

    const tip = tipOf(mouth);
    state.tipX = tip.x;
    state.tipY = tip.y;
    if (state.phase === IDLE) {
      state.prevX = tip.x;
      state.prevY = tip.y;
    }
  }

  function reset() {
    state.phase = IDLE;
    state.length = 0;
    state.cooldown = 0;
    state.struck.clear();
    state.wobble = 0;
  }

  /** Freeze the tongue mid-lash for a screenshot: the same state the live snap produces. */
  function pose(mouth, angle, length, taut = 0.5, phase = EXTEND) {
    state.angle = angle;
    state.length = length;
    state.reach = TONGUE.maxLength;
    state.phase = phase;
    state.taut = taut;
    state.wobble = 0.5;
    const tip = tipOf(mouth);
    state.tipX = tip.x;
    state.tipY = tip.y;
    state.prevX = tip.x - Math.cos(angle) * 34;
    state.prevY = tip.y - Math.sin(angle) * 34;
  }

  function active() {
    return state.phase === IDLE ? false : state;
  }

  return { state, setAim, snap, update, reset, pose, active, tipOf };
}

/** The vine itself: an ink outline, a coral body, a pale highlight and the bulb at the tip. */
export function drawTongue(context, tongue, mouth, time) {
  const state = tongue.state;
  if (state.phase === IDLE && state.length < 2) return;

  const tip = { x: state.tipX, y: state.tipY };
  const nx = Math.cos(state.angle);
  const ny = Math.sin(state.angle);
  const wobble = Math.sin(time * 22) * 2.4 * clamp(state.length / 260, 0, 1);
  const midX = mouth.x + nx * state.length * 0.55 - ny * wobble;
  const midY = mouth.y + ny * state.length * 0.55 + nx * wobble;

  context.save();
  context.lineCap = 'round';

  // Ink edge, then the body: two strokes give a thick vine a clean silhouette.
  context.strokeStyle = '#2b0d0a';
  context.lineWidth = TONGUE.widthBase + 8;
  context.beginPath();
  context.moveTo(mouth.x, mouth.y);
  context.quadraticCurveTo(midX, midY, tip.x, tip.y);
  context.stroke();

  const body = context.createLinearGradient(mouth.x, mouth.y, tip.x, tip.y);
  body.addColorStop(0, '#b8392f');
  body.addColorStop(0.5, PALETTE.ember);
  body.addColorStop(1, '#ff9b6d');
  context.strokeStyle = body;
  context.lineWidth = TONGUE.widthBase;
  context.beginPath();
  context.moveTo(mouth.x, mouth.y);
  context.quadraticCurveTo(midX, midY, tip.x, tip.y);
  context.stroke();

  context.strokeStyle = rgba('#ffd2b8', 0.5);
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(mouth.x - ny * 3, mouth.y + nx * 3);
  context.quadraticCurveTo(midX - ny * 3, midY + nx * 3, tip.x - ny * 2, tip.y + nx * 2);
  context.stroke();

  // The bulb: a small heart of muscle that is the actual catcher.
  const bulb = context.createRadialGradient(tip.x - 4, tip.y - 4, 2, tip.x, tip.y, TONGUE.catchRadius * 1.5);
  bulb.addColorStop(0, '#ffe6cf');
  bulb.addColorStop(0.45, '#ff8b5e');
  bulb.addColorStop(1, '#a82f24');
  context.fillStyle = bulb;
  context.beginPath();
  context.arc(tip.x, tip.y, TONGUE.catchRadius, 0, TAU);
  context.fill();
  context.strokeStyle = rgba('#2b0d0a', 0.8);
  context.lineWidth = 2.5;
  context.stroke();

  // A faint wet shine, and a puff of speed while the tongue is out.
  context.globalAlpha = 0.35;
  context.fillStyle = '#fff3e2';
  context.beginPath();
  context.ellipse(tip.x - 4, tip.y - 5, 4.5, 3, -0.6, 0, TAU);
  context.fill();
  context.restore();
}

/** The aiming reticle drawn under the HUD: ember on a bug, danger red on a bee, bone on nothing. */
export function drawAim(context, x, y, mode, cooldownRatio, time) {
  const color = mode === 'bee' ? PALETTE.danger : mode === 'bug' ? PALETTE.emberHot : PALETTE.bone;
  const radius = mode === 'empty' ? 16 : 22;
  context.save();
  context.translate(x, y);
  context.strokeStyle = rgba(color, 0.75);
  context.lineWidth = 2;

  context.beginPath();
  context.arc(0, 0, radius, 0, TAU);
  context.stroke();

  // Four ticks, rotating slowly, so the reticle reads as a tool rather than a cursor.
  context.rotate(time * 0.9);
  for (let index = 0; index < 4; index += 1) {
    context.rotate(Math.PI / 2);
    context.beginPath();
    context.moveTo(radius + 3, 0);
    context.lineTo(radius + 10, 0);
    context.stroke();
  }
  context.rotate(-time * 0.9);

  context.fillStyle = rgba(color, 0.9);
  context.beginPath();
  context.arc(0, 0, 2.4, 0, TAU);
  context.fill();

  // Cooldown arc: the reason a snap is not ready yet.
  if (cooldownRatio > 0) {
    context.strokeStyle = rgba(PALETTE.danger, 0.8);
    context.lineWidth = 3;
    context.beginPath();
    context.arc(0, 0, radius + 14, -Math.PI / 2, -Math.PI / 2 + TAU * cooldownRatio);
    context.stroke();
  }
  context.restore();
}

/** Distance from the aim to a bug, used to colour the reticle. */
export function aimMode(x, y, bugs, bees) {
  for (const bee of bees) if (distance(x, y, bee.x, bee.y) <= bee.radius + 16) return 'bee';
  for (const bug of bugs) if (distance(x, y, bug.x, bug.y) <= bug.radius + 18) return 'bug';
  return 'empty';
}
