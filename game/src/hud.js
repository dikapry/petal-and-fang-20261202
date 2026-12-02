// The interface: score at the top, wave and best at the right, three petal lives at the left, the
// combo and the tongue's cooldown at the right, and the title, pause and game-over cards. Text is
// Georgia or a system monospace; nothing is loaded, so the HUD is sharp in a shrunk contact sheet.

import { FIELD, FONT_MONO, FONT_SERIF, HUD, LIVES, PALETTE } from './config.js';
import { clamp, petalPath, roundRectPath, spacedText } from './utils.js';

function label(context, text, x, y, size, color, align = 'left', spacing = 2.2) {
  context.font = `${size}px ${FONT_MONO}`;
  context.fillStyle = color;
  context.textBaseline = 'alphabetic';
  spacedText(context, text, x, y, spacing, align);
}

function num(value) {
  return value.toLocaleString('en-US');
}

function rule(context, x, y, width, color, alpha = 0.7) {
  context.globalAlpha = alpha;
  context.fillStyle = color;
  context.fillRect(x - width / 2, y, width, 1.4);
  context.globalAlpha = 1;
}

function petalIcon(context, x, y, size, active) {
  context.save();
  context.translate(x, y);
  context.rotate(-0.35);
  if (active) {
    const gradient = context.createLinearGradient(0, -size, 0, size * 0.4);
    gradient.addColorStop(0, '#fff8ea');
    gradient.addColorStop(0.7, PALETTE.bone);
    gradient.addColorStop(1, PALETTE.boneDim);
    context.fillStyle = gradient;
  } else {
    context.fillStyle = 'rgba(22, 36, 26, 0.7)';
  }
  petalPath(context, size * 1.55, size * 0.64);
  context.fill();
  context.strokeStyle = active ? 'rgba(11, 15, 12, 0.6)' : 'rgba(158, 144, 122, 0.4)';
  context.lineWidth = 1.6;
  context.stroke();
  if (active) {
    context.globalAlpha = 0.45;
    context.strokeStyle = PALETTE.ember;
    context.lineWidth = 1.2;
    context.beginPath();
    context.moveTo(0, -size * 0.2);
    context.lineTo(0, -size * 1.18);
    context.stroke();
  }
  context.restore();
  context.globalAlpha = 1;
}

function scoreBlock(context, state) {
  context.save();
  context.textAlign = 'center';
  label(context, 'SCORE', FIELD.width / 2, 27, 12, 'rgba(242, 232, 213, 0.62)', 'center', 4);
  context.font = `700 48px ${FONT_SERIF}`;
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.fillStyle = 'rgba(4, 7, 5, 0.65)';
  context.fillText(num(state.score), FIELD.width / 2 + 2, 82);
  context.fillStyle = PALETTE.bone;
  context.fillText(num(state.score), FIELD.width / 2, 80);
  rule(context, FIELD.width / 2, 92, 128, PALETTE.ember, 0.85);
  context.restore();
}

function waveBlock(context, state) {
  context.save();
  context.textAlign = 'right';
  label(context, 'WAVE', FIELD.width - HUD.margin, 28, 12, 'rgba(242, 232, 213, 0.62)', 'right', 3.4);
  context.font = `700 32px ${FONT_SERIF}`;
  context.fillStyle = PALETTE.bone;
  context.fillText(String(state.wave).padStart(2, '0'), FIELD.width - HUD.margin, 62);
  label(context, `BEST ${num(state.best)}`, FIELD.width - HUD.margin, 82, 11, 'rgba(242, 232, 213, 0.5)', 'right', 1.4);
  context.restore();
}

function livesBlock(context, state) {
  context.save();
  label(context, 'PETALS', HUD.margin, 626, 12, 'rgba(242, 232, 213, 0.62)', 'left', 3);
  for (let index = 0; index < LIVES; index += 1) {
    petalIcon(context, HUD.margin + 17 + index * 38, 668, 19, index < state.lives);
  }
  context.restore();
}

function comboBlock(context, state, tongue) {
  const right = FIELD.width - HUD.margin;
  const left = right - 172;
  context.save();
  label(context, 'COMBO', right, 618, 12, 'rgba(242, 232, 213, 0.62)', 'right', 3);
  const hot = state.combo > 1;
  context.font = `700 ${hot ? 42 : 34}px ${FONT_SERIF}`;
  context.textAlign = 'right';
  context.fillStyle = hot ? PALETTE.gold : 'rgba(242, 232, 213, 0.45)';
  context.fillText(`x${state.combo}`, right, 663);

  // The combo window: drains to empty over 3.5 s without a meal.
  const ratio = hot ? clamp(state.comboTimer / 3.5, 0, 1) : 0;
  context.fillStyle = 'rgba(242, 232, 213, 0.12)';
  context.fillRect(left, 674, 172, 4);
  if (hot) {
    context.fillStyle = PALETTE.gold;
    context.fillRect(left, 674, 172 * ratio, 4);
  }

  // The tongue's cooldown bar, and a word that flips when the snap is ready.
  const ready = tongue.cooldownRatio();
  label(context, 'SNAP', left, 700, 10, 'rgba(242, 232, 213, 0.48)', 'left', 2);
  context.fillStyle = 'rgba(242, 232, 213, 0.12)';
  context.fillRect(left + 46, 694, 126, 4);
  context.fillStyle = ready >= 1 ? PALETTE.tealPale : PALETTE.coralDeep;
  context.fillRect(left + 46, 694, 126 * ready, 4);
  context.restore();
}

function muteIcon(context, muted) {
  context.save();
  context.translate(32, 34);
  context.strokeStyle = 'rgba(242, 232, 213, 0.45)';
  context.lineWidth = 1.6;
  context.beginPath();
  context.moveTo(0, -4);
  context.lineTo(4, -4);
  context.lineTo(9, -9);
  context.lineTo(9, 9);
  context.lineTo(4, 4);
  context.lineTo(0, 4);
  context.closePath();
  context.stroke();
  context.beginPath();
  context.arc(11, 0, 5, -0.9, 0.9);
  context.stroke();
  if (muted) {
    context.strokeStyle = PALETTE.danger;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(-3, -10);
    context.lineTo(15, 10);
    context.stroke();
  }
  context.restore();
}

export function drawHud(context, game, time) {
  const { state } = game;
  scoreBlock(context, state);
  waveBlock(context, state);
  livesBlock(context, state);
  comboBlock(context, state, game.tongue);
  muteIcon(context, state.muted);

  if (state.bannerTimer > 0) {
    const total = state.banner === 'NIGHT BLOOM' ? 3.4 : 2.4;
    const fadeIn = clamp((total - state.bannerTimer) / 0.25, 0, 1);
    const fadeOut = clamp(state.bannerTimer / 0.5, 0, 1);
    const alpha = Math.min(fadeIn, fadeOut);
    context.save();
    context.globalAlpha = alpha;
    context.textAlign = 'center';
    context.fillStyle = 'rgba(7, 10, 8, 0.38)';
    roundRectPath(context, FIELD.width / 2 - 258, 118, 516, 82, 8);
    context.fill();
    context.font = `700 38px ${FONT_SERIF}`;
    context.fillStyle = state.banner === 'NIGHT BLOOM' ? PALETTE.gold : PALETTE.bone;
    context.fillText(state.banner, FIELD.width / 2, 158);
    label(context, state.bannerSub.toUpperCase(), FIELD.width / 2, 182, 11, 'rgba(242, 232, 213, 0.7)', 'center', 2.4);
    rule(context, FIELD.width / 2, 192, 92, state.banner === 'NIGHT BLOOM' ? PALETTE.gold : PALETTE.ember, 0.7);
    context.restore();
  }
  context.globalAlpha = 1;
}

function titleFlowerGlow(context) {
  const glow = context.createRadialGradient(640, 470, 40, 640, 470, 330);
  glow.addColorStop(0, 'rgba(228, 87, 46, 0.16)');
  glow.addColorStop(1, 'rgba(228, 87, 46, 0)');
  context.fillStyle = glow;
  context.fillRect(280, 180, 720, 540);
}

export function drawTitle(context, game, time) {
  const { state } = game;
  titleFlowerGlow(context);

  context.save();
  context.textAlign = 'center';
  // A soft dark plate keeps the title readable over the moonlit leaves.
  const plate = context.createLinearGradient(0, 52, 0, 300);
  plate.addColorStop(0, 'rgba(5, 9, 6, 0.72)');
  plate.addColorStop(0.7, 'rgba(5, 9, 6, 0.42)');
  plate.addColorStop(1, 'rgba(5, 9, 6, 0)');
  context.fillStyle = plate;
  context.fillRect(0, 0, FIELD.width, 320);

  label(context, 'A GARDEN ARCADE GAME', FIELD.width / 2, 92, 12, PALETTE.gold, 'center', 5.4);

  context.font = `700 84px ${FONT_SERIF}`;
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.fillStyle = 'rgba(3, 5, 3, 0.8)';
  spacedText(context, 'PETAL & FANG', FIELD.width / 2 + 3, 178, 3);
  context.fillStyle = PALETTE.bone;
  spacedText(context, 'PETAL & FANG', FIELD.width / 2, 175, 3);

  context.font = `italic 22px ${FONT_SERIF}`;
  context.fillStyle = PALETTE.boneDim;
  context.fillText('a garden arcade game', FIELD.width / 2, 211);
  rule(context, FIELD.width / 2, 231, 124, PALETTE.ember, 0.8);

  label(
    context,
    'MOVE TO AIM · CLICK TO SNAP · LET THE BEES PASS',
    FIELD.width / 2,
    266,
    13,
    'rgba(242, 232, 213, 0.86)',
    'center',
    2.2,
  );
  label(context, 'SNAP THE BEETLES · NEVER SNAP THE BEES', FIELD.width / 2, 292, 10, 'rgba(242, 232, 213, 0.42)', 'center', 2);

  // The begin button breathes; clicking anywhere starts, this just says so.
  const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
  // A solid ink plate keeps the begin button legible over the pot and stem behind it.
  context.fillStyle = 'rgba(6, 10, 7, 0.86)';
  roundRectPath(context, FIELD.width / 2 - 164, 574, 328, 52, 7);
  context.fill();
  context.fillStyle = `rgba(228, 87, 46, ${0.14 + pulse * 0.1})`;
  roundRectPath(context, FIELD.width / 2 - 160, 578, 320, 44, 5);
  context.fill();
  context.strokeStyle = `rgba(228, 87, 46, ${0.66 + pulse * 0.3})`;
  context.lineWidth = 1.8;
  roundRectPath(context, FIELD.width / 2 - 164, 574, 328, 52, 7);
  context.stroke();
  label(context, 'CLICK TO BEGIN', FIELD.width / 2, 606, 16, PALETTE.bone, 'center', 3.2);

  label(context, `BEST ${num(state.best)}`, FIELD.width - HUD.margin, 694, 12, 'rgba(242, 232, 213, 0.75)', 'right', 1.6);
  label(context, 'M · MUTE', HUD.margin, 694, 11, 'rgba(242, 232, 213, 0.4)', 'left', 1.6);
  context.restore();
}

export function drawPaused(context) {
  context.save();
  context.fillStyle = 'rgba(5, 9, 6, 0.66)';
  context.fillRect(0, 0, FIELD.width, FIELD.height);
  context.textAlign = 'center';
  context.font = `700 58px ${FONT_SERIF}`;
  context.fillStyle = PALETTE.bone;
  context.fillText('PAUSED', FIELD.width / 2, 340);
  label(context, 'P TO RESUME · R TO RESTART · M MUTE', FIELD.width / 2, 386, 13, 'rgba(242, 232, 213, 0.62)', 'center', 2.4);
  rule(context, FIELD.width / 2, 362, 92, PALETTE.ember, 0.8);
  context.restore();
}

export function drawGameOver(context, game, time) {
  const { state } = game;
  context.save();
  const shade = context.createLinearGradient(0, 0, 0, FIELD.height);
  shade.addColorStop(0, 'rgba(5, 8, 6, 0.86)');
  shade.addColorStop(0.52, 'rgba(5, 8, 6, 0.42)');
  shade.addColorStop(1, 'rgba(5, 8, 6, 0.62)');
  context.fillStyle = shade;
  context.fillRect(0, 0, FIELD.width, FIELD.height);

  context.textAlign = 'center';
  label(context, 'THE BLOOM IS CLOSED', FIELD.width / 2, 94, 11, 'rgba(242, 232, 213, 0.45)', 'center', 4.4);
  context.font = `700 58px ${FONT_SERIF}`;
  context.fillStyle = PALETTE.bone;
  context.fillText('THE GARDEN SLEEPS', FIELD.width / 2, 154);
  rule(context, FIELD.width / 2, 176, 150, PALETTE.ember, 0.75);

  label(context, 'FINAL SCORE', FIELD.width / 2, 226, 12, 'rgba(242, 232, 213, 0.62)', 'center', 4.2);
  context.font = `700 76px ${FONT_SERIF}`;
  context.fillStyle = PALETTE.gold;
  context.fillText(num(state.score), FIELD.width / 2, 300);
  if (state.newBest) {
    label(context, 'NEW BEST', FIELD.width / 2, 330, 11, PALETTE.gold, 'center', 3.2);
  }

  context.font = `700 17px ${FONT_MONO}`;
  context.fillStyle = PALETTE.boneDim;
  spacedText(context, `BEST ${num(state.best)}`, FIELD.width / 2 - 150, 372, 1.6, 'center');
  spacedText(context, `WAVE REACHED ${state.wave}`, FIELD.width / 2 + 150, 372, 1.6, 'center');
  context.strokeStyle = 'rgba(242, 232, 213, 0.18)';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(FIELD.width / 2, 350);
  context.lineTo(FIELD.width / 2, 384);
  context.stroke();

  const pulse = 0.5 + 0.5 * Math.sin(time * 2.4);
  context.fillStyle = `rgba(228, 87, 46, ${0.1 + pulse * 0.08})`;
  roundRectPath(context, FIELD.width / 2 - 168, 600, 336, 48, 6);
  context.fill();
  context.strokeStyle = `rgba(228, 87, 46, ${0.5 + pulse * 0.3})`;
  context.lineWidth = 1.5;
  context.stroke();
  label(context, 'CLICK TO REPLANT', FIELD.width / 2, 630, 15, PALETTE.bone, 'center', 3);
  label(context, 'R · INSTANT RESTART', FIELD.width / 2, 672, 10, 'rgba(242, 232, 213, 0.45)', 'center', 2.2);
  context.restore();
}
