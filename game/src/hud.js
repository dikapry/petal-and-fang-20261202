// hud.js — everything that is written on the glass: the score row, the petal lives, the combo
// meter, the wave banner, and the three cards (title, pause, game over).

import { FIELD, FONT_MONO, FONT_SERIF, PALETTE, WAVE } from './config.js';
import { clamp, distance, formatScore, pad2, rgba } from './utils.js';
import { drawWiltedFlower } from './flower.js';

/** A letterspaced label: the cabinet's small-caps voice, used for every heading. */
export function label(context, text, x, y, { size = 12, color = PALETTE.boneDim, align = 'left', spacing = 5, weight = '600' } = {}) {
  context.save();
  context.font = `${weight} ${size}px ${FONT_MONO}`;
  context.fillStyle = color;
  context.textBaseline = 'alphabetic';
  const widths = [...text].map((character) => context.measureText(character).width);
  const total = widths.reduce((sum, w) => sum + w, 0) + spacing * (widths.length - 1);
  let cursor = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  for (let index = 0; index < text.length; index += 1) {
    context.fillText(text[index], cursor, y);
    cursor += widths[index] + spacing;
  }
  context.restore();
  return total;
}

/** A big number with a cast shadow and an optional glow: the score must win against the garden. */
export function shadowText(context, text, x, y, { font, color, align = 'center', glow = 0.5 }) {
  context.save();
  context.font = font;
  context.textAlign = align;
  context.textBaseline = 'alphabetic';
  context.fillStyle = rgba('#000000', 0.55);
  context.fillText(text, x + 2, y + 3);
  if (glow > 0) {
    context.shadowColor = rgba(color, 0.7);
    context.shadowBlur = 22 * glow;
  }
  context.fillStyle = color;
  context.fillText(text, x, y);
  context.restore();
}

/** The HUD: score at the top, wave at the top right, petals and combo in the bottom corners. */
export function drawHud(context, game) {
  const { state } = game;

  const scrim = context.createLinearGradient(0, 0, 0, 132);
  scrim.addColorStop(0, 'rgba(3,7,5,0.82)');
  scrim.addColorStop(1, 'rgba(3,7,5,0)');
  context.fillStyle = scrim;
  context.fillRect(0, 0, FIELD.width, 132);

  label(context, 'SCORE', FIELD.width / 2, 34, { align: 'center', size: 12, spacing: 7 });
  shadowText(context, formatScore(state.score), FIELD.width / 2, 88, {
    font: `700 62px ${FONT_MONO}`,
    color: PALETTE.bone,
    glow: 0.35,
  });

  label(context, 'BEST', 40, 34, { size: 11, spacing: 5 });
  shadowText(context, formatScore(state.best), 40, 66, {
    font: `700 24px ${FONT_MONO}`,
    color: PALETTE.boneDim,
    align: 'left',
    glow: 0,
  });

  label(context, 'WAVE', FIELD.width - 44, 34, { size: 11, spacing: 5, align: 'right' });
  shadowText(context, pad2(state.wave), FIELD.width - 44, 78, {
    font: `700 44px ${FONT_MONO}`,
    color: state.night > 0.05 ? PALETTE.gold : PALETTE.bone,
    align: 'right',
    glow: 0.45,
  });

  // How far this wave has come: bugs eaten against the wave's own quota.
  const progress = clamp(state.waveBugs / WAVE.bugs, 0, 1);
  context.fillStyle = rgba(PALETTE.bone, 0.16);
  context.fillRect(FIELD.width - 198, 94, 154, 5);
  context.fillStyle = state.night > 0.05 ? PALETTE.gold : PALETTE.ember;
  context.fillRect(FIELD.width - 198, 94, 154 * progress, 5);

  // Petal lives, bottom left, drawn as the flower's own petals.
  label(context, 'PETALS', 46, 630, { size: 11, spacing: 5 });
  for (let index = 0; index < 3; index += 1) {
    const filled = index < state.lives;
    context.save();
    context.translate(62 + index * 40, 664);
    context.rotate(-0.5);
    const gradient = context.createLinearGradient(0, 0, 32, 0);
    if (filled) {
      gradient.addColorStop(0, PALETTE.bone);
      gradient.addColorStop(0.6, '#f7edda');
      gradient.addColorStop(1, '#c8b795');
    } else {
      gradient.addColorStop(0, '#2a2a25');
      gradient.addColorStop(1, '#1a1a17');
    }
    context.fillStyle = gradient;
    context.beginPath();
    context.moveTo(0, 0);
    context.quadraticCurveTo(12, -15, 32, 0);
    context.quadraticCurveTo(12, 15, 0, 0);
    context.fill();
    context.strokeStyle = filled ? rgba('#4a3c2a', 0.75) : rgba('#3a3a33', 0.6);
    context.lineWidth = 1.6;
    context.stroke();
    context.restore();
  }

  // Combo, bottom right, with the decay bar so a slipping chain is visible before it breaks.
  const comboTint = state.combo >= 7 ? PALETTE.gold : state.combo >= 4 ? PALETTE.emberHot : PALETTE.bone;
  label(context, 'COMBO', FIELD.width - 44, 630, { size: 11, spacing: 5, align: 'right' });
  shadowText(context, `x${state.combo}`, FIELD.width - 44, 676, {
    font: `700 40px ${FONT_MONO}`,
    color: comboTint,
    align: 'right',
    glow: state.combo >= 4 ? 0.55 : 0.2,
  });
  const comboBar = state.combo > 1 ? clamp(state.comboTimer / 4.2, 0, 1) : 0;
  context.fillStyle = rgba(PALETTE.bone, 0.14);
  context.fillRect(FIELD.width - 198, 690, 154, 4);
  context.fillStyle = comboTint;
  context.fillRect(FIELD.width - 198, 690, 154 * comboBar, 4);

  if (state.screen === 'title') return;

  label(context, 'SNAP', FIELD.width / 2, 690, { align: 'center', size: 10, spacing: 4, color: rgba(PALETTE.boneDim, 0.55) });
}

/** The wave banner: WAVE 7 or NIGHT BLOOM, sliding in above the score line. */
export function drawBanner(context, game) {
  const { banner, bannerSub, bannerTimer } = game.state;
  if (!banner || bannerTimer <= 0) return;
  const alpha = clamp(bannerTimer / 0.7, 0, 1) * clamp(1 - (bannerTimer - 2.2) / 0.6, 0, 1);
  const night = banner === 'NIGHT BLOOM';
  context.save();
  context.globalAlpha = clamp(alpha, 0, 1);
  shadowText(context, banner, FIELD.width / 2, 176, {
    font: `700 46px ${FONT_SERIF}`,
    color: night ? PALETTE.gold : PALETTE.bone,
    glow: 0.9,
  });
  if (bannerSub) {
    label(context, bannerSub.toUpperCase(), FIELD.width / 2, 202, {
      align: 'center',
      size: 12,
      spacing: 4,
      color: rgba(night ? PALETTE.goldPale : PALETTE.boneDim, 0.9),
    });
  }
  context.restore();
}

/** The title card: the name, the one rule, and the door in. */
export function drawTitleCard(context, game, time) {
  const { state } = game;
  context.save();
  const wash = context.createLinearGradient(0, 0, 0, FIELD.height);
  wash.addColorStop(0, 'rgba(3,7,5,0.88)');
  wash.addColorStop(0.55, 'rgba(3,7,5,0.46)');
  wash.addColorStop(1, 'rgba(3,7,5,0.12)');
  context.fillStyle = wash;
  context.fillRect(0, 0, FIELD.width, FIELD.height);

  label(context, 'A GARDEN ARCADE', FIELD.width / 2, 128, { align: 'center', size: 13, spacing: 10, color: PALETTE.gold });

  // PETAL & FANG, set in one line with an ember ampersand between the two words.
  context.save();
  context.textAlign = 'center';
  context.textBaseline = 'alphabetic';
  context.font = `700 92px ${FONT_SERIF}`;
  context.fillStyle = rgba('#000000', 0.6);
  context.fillText('PETAL', FIELD.width / 2 - 232, 266);
  context.fillText('FANG', FIELD.width / 2 + 216, 266);
  context.fillStyle = PALETTE.bone;
  context.shadowColor = rgba(PALETTE.bone, 0.3);
  context.shadowBlur = 26;
  context.fillText('PETAL', FIELD.width / 2 - 234, 262);
  context.fillText('FANG', FIELD.width / 2 + 214, 262);
  context.shadowBlur = 20;
  context.shadowColor = rgba(PALETTE.ember, 0.9);
  context.font = `700 62px ${FONT_SERIF}`;
  context.fillStyle = PALETTE.ember;
  context.fillText('&', FIELD.width / 2 - 6, 258);
  context.restore();

  label(context, 'SNAP THE BEETLES · LET THE BEES PASS', FIELD.width / 2, 318, {
    align: 'center',
    size: 12,
    spacing: 5,
    color: PALETTE.boneDim,
  });

  const items = [
    ['MOVE', 'to aim the tongue'],
    ['CLICK', 'to snap'],
    ['MIND', 'a bee costs a petal'],
  ];
  items.forEach(([head, sub], index) => {
    const x = FIELD.width / 2 + (index - 1) * 292;
    context.strokeStyle = rgba(PALETTE.bone, 0.15);
    context.lineWidth = 1;
    context.beginPath();
    context.roundRect(x - 116, 372, 232, 72, 8);
    context.stroke();
    label(context, head, x, 402, { align: 'center', size: 15, spacing: 6, color: PALETTE.bone });
    label(context, sub.toUpperCase(), x, 424, { align: 'center', size: 10, spacing: 2.5 });
  });

  const pulse = 0.55 + 0.45 * Math.sin(time * 2.6);
  context.save();
  context.globalAlpha = pulse;
  label(context, 'CLICK TO BEGIN', FIELD.width / 2, 618, {
    align: 'center',
    size: 20,
    spacing: 8,
    color: PALETTE.goldPale,
    weight: '700',
  });
  context.restore();

  label(context, `BEST ${formatScore(state.best)}`, FIELD.width / 2, 654, {
    align: 'center',
    size: 11,
    spacing: 4,
  });
  context.restore();
}

/** The game-over card: a dark panel over the garden, the sleeping flower, and the final score. */
export function drawGameOverCard(context, game, time) {
  const { state } = game;
  context.save();
  context.fillStyle = 'rgba(3,6,4,0.86)';
  context.fillRect(0, 0, FIELD.width, FIELD.height);

  // One panel holds the whole card: it reads as a cabinet screen, not as text floating on moss.
  const panelW = 780;
  const panelH = 470;
  const panelX = (FIELD.width - panelW) / 2;
  const panelY = 138;
  const panel = context.createLinearGradient(0, panelY, 0, panelY + panelH);
  panel.addColorStop(0, 'rgba(18,28,21,0.94)');
  panel.addColorStop(1, 'rgba(9,15,11,0.96)');
  context.fillStyle = panel;
  context.beginPath();
  context.roundRect(panelX, panelY, panelW, panelH, 14);
  context.fill();
  context.strokeStyle = rgba(PALETTE.bone, 0.22);
  context.lineWidth = 1.5;
  context.stroke();

  // A pair of ember rules at the panel's top edge.
  context.fillStyle = rgba(PALETTE.ember, 0.85);
  context.fillRect(panelX + 40, panelY, 120, 3);
  context.fillRect(panelX + panelW - 160, panelY, 120, 3);

  drawWiltedFlower(context, FIELD.width / 2, panelY + 96, clamp((state.time - state.overAt) / 0.8, 0, 1));

  label(context, 'THE GARDEN SLEEPS', FIELD.width / 2, panelY + 196, {
    align: 'center',
    size: 16,
    spacing: 10,
    color: PALETTE.boneDim,
  });

  label(context, 'FINAL SCORE', FIELD.width / 2, panelY + 232, {
    align: 'center',
    size: 12,
    spacing: 8,
    color: PALETTE.gold,
  });
  shadowText(context, formatScore(state.score), FIELD.width / 2, panelY + 316, {
    font: `700 96px ${FONT_MONO}`,
    color: PALETTE.bone,
    glow: 0.7,
  });

  if (state.newBest) {
    context.save();
    context.translate(FIELD.width / 2 + 252, panelY + 258);
    context.rotate(-0.09);
    context.strokeStyle = PALETTE.gold;
    context.fillStyle = rgba(PALETTE.gold, 0.16);
    context.lineWidth = 1.5;
    context.beginPath();
    context.roundRect(-56, -21, 112, 40, 5);
    context.fill();
    context.stroke();
    context.restore();
    label(context, 'NEW BEST', FIELD.width / 2 + 252, panelY + 265, {
      align: 'center',
      size: 12,
      spacing: 3,
      color: PALETTE.goldPale,
      weight: '700',
    });
  }

  const stats = [
    ['WAVE REACHED', pad2(state.wave)],
    ['BUGS EATEN', String(state.bugsEaten)],
    ['BEST COMBO', `x${state.bestCombo}`],
    ['BEST', formatScore(state.best)],
  ];
  stats.forEach(([head, value], index) => {
    const x = FIELD.width / 2 + (index - 1.5) * 186;
    label(context, head, x, panelY + 366, { align: 'center', size: 10, spacing: 3 });
    shadowText(context, value, x, panelY + 404, { font: `700 32px ${FONT_MONO}`, color: PALETTE.bone, glow: 0 });
  });

  const pulse = 0.5 + 0.5 * Math.sin(time * 2.8);
  context.save();
  context.globalAlpha = 0.55 + 0.45 * pulse;
  label(context, 'CLICK TO REPLANT', FIELD.width / 2, panelY + 452, {
    align: 'center',
    size: 16,
    spacing: 7,
    color: PALETTE.goldPale,
    weight: '700',
  });
  context.restore();
  context.restore();
}

/** The pause card is deliberately plain: the garden stays visible behind it. */
export function drawPauseCard(context) {
  context.save();
  context.fillStyle = 'rgba(3,7,5,0.62)';
  context.fillRect(0, 0, FIELD.width, FIELD.height);
  shadowText(context, 'PAUSED', FIELD.width / 2, FIELD.height / 2 - 6, {
    font: `700 56px ${FONT_SERIF}`,
    color: PALETTE.bone,
    glow: 0.4,
  });
  label(context, 'CLICK OR PRESS P TO RESUME', FIELD.width / 2, FIELD.height / 2 + 40, {
    align: 'center',
    size: 12,
    spacing: 5,
  });
  context.restore();
}

export { distance };
