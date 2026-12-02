// render.js — the camera. It composes one frame from the game's state: the garden, the
// creatures, the tongue, the bloom, the particles, the reticle, then the glass (HUD and cards).

import { FIELD, PALETTE } from './config.js';
import { TAU, clamp, distance, rgba } from './utils.js';
import { createBackground } from './background.js';
import { drawFlower } from './flower.js';
import { drawAim, drawTongue } from './tongue.js';
import { drawBug } from './bugs.js';
import { drawBee } from './bees.js';
import { drawBanner, drawGameOverCard, drawHud, drawPauseCard, drawTitleCard } from './hud.js';

/** The living scene, painted back to front so the bloom sits in front of what it eats. */
function drawWorld(context, game, time) {
  const { state, flower, tongue, particles, bugs, bees, decorBugs, decorBee } = game;

  const creatures = decorBee ? [...bugs, ...decorBugs] : [...bugs, ...decorBugs];
  creatures.sort((a, b) => a.y - b.y);
  for (const bug of creatures) drawBug(context, bug, time);

  for (const bee of bees) drawBee(context, bee, time);
  if (decorBee) drawBee(context, decorBee, time);

  if (state.screen !== 'title') drawTongue(context, tongue, flower.mouth(), time);
  drawFlower(context, flower, time);
  particles.draw(context);
}

/** The reticle names what a snap would touch: ember for a beetle, danger red for a bee. */
function drawReticle(context, game, time) {
  if (game.state.screen !== 'play') return;
  const { state, bugs, bees, tongue } = game;
  let mode = 'empty';
  for (const bee of bees) {
    if (distance(state.aimX, state.aimY, bee.x, bee.y) <= bee.radius + 16) mode = 'bee';
  }
  if (mode === 'empty') {
    for (const bug of bugs) {
      if (distance(state.aimX, state.aimY, bug.x, bug.y) <= bug.radius + 18) mode = 'bug';
    }
  }
  drawAim(context, state.aimX, state.aimY, mode, clamp(tongue.state.cooldown / 0.19, 0, 1), time);
}

/** The red bloom of a bite: one frame of colour that decays fast, drawn over the world. */
function drawFlash(context, game) {
  if (game.state.flash <= 0.01) return;
  context.globalAlpha = game.state.flash * 0.34;
  context.fillStyle = game.state.flashColor;
  context.fillRect(0, 0, FIELD.width, FIELD.height);
  context.globalAlpha = 1;
}

/** The near-death warning: a thin red pulse around the frame at the last petal. */
function drawDangerVignette(context, game, time) {
  if (game.state.lives > 1 || game.state.screen !== 'play') return;
  const pulse = 0.16 + 0.12 * Math.sin(time * 4.2);
  const gradient = context.createRadialGradient(
    FIELD.width / 2,
    FIELD.height / 2,
    FIELD.height * 0.34,
    FIELD.width / 2,
    FIELD.height / 2,
    FIELD.height * 0.78,
  );
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, rgba(PALETTE.danger, pulse));
  context.fillStyle = gradient;
  context.fillRect(0, 0, FIELD.width, FIELD.height);
}

/** One frame, whole: world, glass, card. The camera shake moves the world, never the HUD. */
export function createRenderer() {
  const background = createBackground();

  function draw(context, game, time) {
    const { state } = game;
    const shake = state.shake;
    const shakeX = shake > 0 ? Math.sin(time * 84) * 13 * shake : 0;
    const shakeY = shake > 0 ? Math.cos(time * 71) * 10 * shake : 0;

    context.save();
    context.clearRect(0, 0, FIELD.width, FIELD.height);
    context.translate(shakeX, shakeY);
    background.draw(context, time, state.night);
    drawWorld(context, game, time);
    drawReticle(context, game, time);
    context.restore();

    drawDangerVignette(context, game, time);
    drawFlash(context, game);

    if (state.screen === 'title') {
      drawTitleCard(context, game, time);
      return;
    }

    drawHud(context, game);
    drawBanner(context, game);

    if (state.screen === 'paused') drawPauseCard(context);
    if (state.screen === 'over') drawGameOverCard(context, game, time);
  }

  return { draw };
}

export { TAU };
