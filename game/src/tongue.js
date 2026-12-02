// The tongue: a thick vine with a bulb tip. The mouse aims it, a click or Space launches it, and
// it can catch a bug on the way out or the way back. A miss breaks the combo; the cooldown is the
// beat the player learns to play against.

import { PALETTE, TONGUE } from './config.js';
import { TAU, clamp, easeInCubic, easeOutCubic } from './utils.js';

const SAMPLES = 18;

export function createTongue() {
  const state = {
    mode: 'idle',
    phase: 0,
    length: 0,
    targetLength: 0,
    dirX: 0,
    dirY: -1,
    aimX: 640,
    aimY: 200,
    aimLength: 260,
    cooldown: 0,
    struck: new Set(),
    tipX: 640,
    tipY: 452,
    prevX: 640,
    prevY: 452,
    wave: 0,
  };

  function reset() {
    state.mode = 'idle';
    state.phase = 0;
    state.length = 0;
    state.cooldown = 0;
    state.struck.clear();
  }

  /** Point the tongue at the pointer, clamped to the vine's reach. */
  function setAim(mouth, x, y) {
    state.aimX = x;
    state.aimY = y;
    const dx = x - mouth.x;
    const dy = y - mouth.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.001) {
      state.dirX = dx / dist;
      state.dirY = dy / dist;
    }
    state.aimLength = clamp(dist, TONGUE.minLength, TONGUE.maxLength);
  }

  function tipAt(mouth, length, phase) {
    const perpX = -state.dirY;
    const perpY = state.dirX;
    const bow = Math.sin(clamp(phase, 0, 1) * Math.PI) * 9 * (state.mode === 'retract' ? -1 : 1);
    return {
      x: mouth.x + state.dirX * length + perpX * bow,
      y: mouth.y + state.dirY * length + perpY * bow,
    };
  }

  function snap(mouth) {
    if (state.mode !== 'idle' || state.cooldown > 0) return false;
    state.mode = 'extend';
    state.phase = 0;
    state.length = 0;
    state.targetLength = state.aimLength;
    state.struck.clear();
    const start = tipAt(mouth, 0, 0);
    state.tipX = start.x;
    state.tipY = start.y;
    state.prevX = start.x;
    state.prevY = start.y;
    return true;
  }

  function update(dt, mouth) {
    state.cooldown = Math.max(0, state.cooldown - dt);
    const before = { x: state.tipX, y: state.tipY };

    if (state.mode === 'extend') {
      state.phase += dt / TONGUE.extend;
      const t = clamp(state.phase, 0, 1);
      state.length = state.targetLength * easeOutCubic(t);
      if (t >= 1) {
        state.mode = 'retract';
        state.phase = 0;
      }
    } else if (state.mode === 'retract') {
      state.phase += dt / TONGUE.retract;
      const t = clamp(state.phase, 0, 1);
      state.length = state.targetLength * (1 - easeInCubic(t));
      if (t >= 1) {
        state.mode = 'idle';
        state.length = 0;
        state.cooldown = TONGUE.cooldown;
      }
    } else if (state.mode === 'idle') {
      state.length = 0;
    }

    const tip = tipAt(mouth, state.length, state.phase);
    state.prevX = before.x;
    state.prevY = before.y;
    state.tipX = tip.x;
    state.tipY = tip.y;
  }

  /** Freeze a frame of a snap for a screenshot scene. */
  function pose(mouth, angle, length, phase, mode = 'extend') {
    state.mode = mode;
    state.dirX = Math.cos(angle);
    state.dirY = Math.sin(angle);
    state.targetLength = length;
    state.length = length;
    state.phase = phase;
    const tip = tipAt(mouth, length, phase);
    state.tipX = tip.x;
    state.tipY = tip.y;
    state.prevX = tip.x - state.dirX * 8;
    state.prevY = tip.y - state.dirY * 8;
    state.aimX = tip.x;
    state.aimY = tip.y;
    state.aimLength = length;
  }

  function active() {
    return state.mode === 'extend' || state.mode === 'retract' || state.mode === 'posed';
  }

  function cooldownRatio() {
    if (state.mode !== 'idle') return 0;
    return 1 - clamp(state.cooldown / TONGUE.cooldown, 0, 1);
  }

  function drawAim(context, mouth, time) {
    if (state.mode !== 'idle') return;
    const x = mouth.x + state.dirX * state.aimLength;
    const y = mouth.y + state.dirY * state.aimLength;
    const pulse = 0.5 + 0.5 * Math.sin(time * 3);
    context.save();
    context.globalAlpha = 0.2 + pulse * 0.12;
    context.strokeStyle = PALETTE.bone;
    context.lineWidth = 1.4;
    context.beginPath();
    context.moveTo(mouth.x + state.dirX * 118, mouth.y + state.dirY * 118);
    context.lineTo(x - state.dirX * 18, y - state.dirY * 18);
    context.stroke();
    context.globalAlpha = 0.55 + pulse * 0.2;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, y, 13, 0, TAU);
    context.stroke();
    context.beginPath();
    context.moveTo(x - 19, y);
    context.lineTo(x - 10, y);
    context.moveTo(x + 10, y);
    context.lineTo(x + 19, y);
    context.moveTo(x, y - 19);
    context.lineTo(x, y - 10);
    context.moveTo(x, y + 10);
    context.lineTo(x, y + 19);
    context.stroke();
    context.globalAlpha = 0.9;
    context.fillStyle = PALETTE.coral;
    context.beginPath();
    context.arc(x, y, 2.4, 0, TAU);
    context.fill();
    context.restore();
  }

  function draw(context, mouth, time) {
    if (state.mode === 'idle') {
      drawAim(context, mouth, time);
      return;
    }

    const points = [];
    const perpX = -state.dirY;
    const perpY = state.dirX;
    const bowSign = state.mode === 'retract' ? -1 : 1;
    const bow = Math.sin(clamp(state.phase, 0, 1) * Math.PI) * 9 * bowSign;

    for (let index = 0; index <= SAMPLES; index += 1) {
      const t = index / SAMPLES;
      const along = state.length * t;
      const bend = Math.sin(t * Math.PI) * bow * (1 - t * 0.2);
      points.push({
        x: mouth.x + state.dirX * along + perpX * bend,
        y: mouth.y + state.dirY * along + perpY * bend,
        t,
      });
    }

    const widthAt = (t) => 15 * (1 - t * 0.68) + 3.2;

    context.save();
    context.globalAlpha = 0.28;
    context.strokeStyle = '#1a0a08';
    context.lineWidth = 26;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(mouth.x + 3, mouth.y + 6);
    for (let index = 1; index < points.length; index += 1) {
      context.lineTo(points[index].x + 3, points[index].y + 6);
    }
    context.stroke();
    context.globalAlpha = 1;

    // The vine body: a tapered ribbon, outlined in ink and lit along its top edge.
    context.beginPath();
    for (let index = 0; index < points.length; index += 1) {
      const point = points[index];
      const width = widthAt(point.t);
      const x = point.x + perpX * width;
      const y = point.y + perpY * width;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    for (let index = points.length - 1; index >= 0; index -= 1) {
      const point = points[index];
      const width = widthAt(point.t);
      context.lineTo(point.x - perpX * width, point.y - perpY * width);
    }
    context.closePath();
    const body = context.createLinearGradient(mouth.x, mouth.y, state.tipX, state.tipY);
    body.addColorStop(0, PALETTE.coralDeep);
    body.addColorStop(0.42, PALETTE.coral);
    body.addColorStop(1, '#ffb0b6');
    context.fillStyle = body;
    context.fill();
    context.strokeStyle = 'rgba(40, 8, 12, 0.75)';
    context.lineWidth = 2.2;
    context.stroke();

    context.globalAlpha = 0.5;
    context.strokeStyle = '#ffd4d2';
    context.lineWidth = 2;
    context.beginPath();
    for (let index = 0; index < points.length; index += 1) {
      const point = points[index];
      const width = widthAt(point.t) * 0.5;
      const x = point.x + perpX * width;
      const y = point.y + perpY * width;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
    context.globalAlpha = 1;

    // The bulb: a stretched drop of the same vine.
    const stretch = state.mode === 'extend' ? 1.35 : state.mode === 'retract' ? 1.18 : 1.2;
    context.save();
    context.translate(state.tipX, state.tipY);
    context.rotate(Math.atan2(state.dirY, state.dirX));
    const bulb = context.createRadialGradient(-2, -2, 1, 0, 0, TONGUE.tipRadius * 1.5);
    bulb.addColorStop(0, '#ffe1de');
    bulb.addColorStop(0.5, PALETTE.coral);
    bulb.addColorStop(1, PALETTE.coralDeep);
    context.fillStyle = bulb;
    context.beginPath();
    context.ellipse(0, 0, TONGUE.tipRadius * stretch, TONGUE.tipRadius * 0.82, 0, 0, TAU);
    context.fill();
    context.strokeStyle = 'rgba(40, 8, 12, 0.7)';
    context.lineWidth = 1.6;
    context.stroke();
    context.globalAlpha = 0.75;
    context.fillStyle = '#fff4ee';
    context.beginPath();
    context.ellipse(-2, -3, 3.4, 2.2, -0.4, 0, TAU);
    context.fill();
    context.restore();
    context.restore();
  }

  return {
    state,
    reset,
    setAim,
    snap,
    update,
    pose,
    active,
    cooldownRatio,
    draw,
  };
}
