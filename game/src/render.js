// The one painter. It owns the canvas scaling and letterbox, applies screen shake, then composes
// background, flower, bugs, bees, tongue, particles, vignette and HUD in that order. The title,
// pause and game-over cards are painted over the same game view, never as a separate mock-up.

import { FIELD, PALETTE } from './config.js';
import { TAU, clamp } from './utils.js';
import { drawBackground, drawVignette } from './background.js';
import { drawBug } from './bugs.js';
import { drawBee } from './bees.js';
import { drawGameOver, drawHud, drawPaused, drawTitle } from './hud.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './game.js';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d', { alpha: false });
  const view = { scale: 1, x: 0, y: 0, dpr: 1 };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(window.innerWidth * dpr));
    const height = Math.max(1, Math.round(window.innerHeight * dpr));
    canvas.width = width;
    canvas.height = height;
    view.dpr = dpr;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Pointer position in the fixed 1280x720 field, whatever the window size. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const pixelX = (clientX - rect.left) * (canvas.width / rect.width);
    const pixelY = (clientY - rect.top) * (canvas.height / rect.height);
    return {
      x: (pixelX - view.x) / view.scale,
      y: (pixelY - view.y) / view.scale,
    };
  }

  function drawScene(game, time, shake) {
    const { state } = game;
    context.save();
    if (shake > 0.001) {
      const amount = shake * 13;
      context.translate(Math.sin(time * 91) * amount, Math.cos(time * 77) * amount * 0.7);
    }
    drawBackground(context, time, state.night);
    game.flower.draw(context, time);
    for (let index = 0; index < game.bugs.length; index += 1) drawBug(context, game.bugs[index], time);
    for (let index = 0; index < game.bees.length; index += 1) drawBee(context, game.bees[index], time);
    if (state.screen === SCREEN_PLAY) game.tongue.draw(context, game.mouth(), time);
    game.particles.draw(context);
    context.restore();

    drawVignette(context);

    // A low-life warning rim: the garden itself turns red when only one petal is left.
    if (state.screen === SCREEN_PLAY && state.lives === 1) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
      const rim = context.createRadialGradient(
        FIELD.width / 2,
        FIELD.height / 2,
        260,
        FIELD.width / 2,
        FIELD.height / 2,
        720,
      );
      rim.addColorStop(0, 'rgba(215, 38, 61, 0)');
      rim.addColorStop(1, `rgba(215, 38, 61, ${0.07 + pulse * 0.05})`);
      context.fillStyle = rim;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  function drawTitleScene(game, time) {
    drawBackground(context, time, 0.15);
    game.flower.draw(context, time);
    for (let index = 0; index < game.decorBugs.length; index += 1) {
      drawBug(context, game.decorBugs[index], time);
    }
    if (game.decorBee) drawBee(context, game.decorBee, time);
    drawVignette(context);
    drawTitle(context, game, time);
  }

  function draw(game, time) {
    const { state } = game;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.ink;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.imageSmoothingEnabled = true;

    if (state.screen === SCREEN_TITLE) {
      drawTitleScene(game, time);
      return;
    }

    drawScene(game, time, state.shake);

    if (state.screen === SCREEN_OVER) {
      drawGameOver(context, game, time);
    } else {
      drawHud(context, game, time);
      if (state.screen === SCREEN_PAUSED) drawPaused(context);
    }

    if (state.flash > 0.001) {
      context.globalAlpha = clamp(state.flash, 0, 1) * 0.35;
      context.fillStyle = state.flashColor;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      context.globalAlpha = 1;
    }

    // A thin ember border sits inside the letterbox, so the field reads as a cabinet screen.
    context.strokeStyle = 'rgba(228, 87, 46, 0.16)';
    context.lineWidth = 2;
    context.strokeRect(1, 1, FIELD.width - 2, FIELD.height - 2);
    context.beginPath();
    context.arc(FIELD.width / 2, FIELD.height - 10, 2, 0, TAU);
    context.fillStyle = 'rgba(228, 87, 46, 0.4)';
    context.fill();
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, resize, toField, view };
}
