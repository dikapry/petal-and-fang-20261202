// Boot and the one loop. Input is read every frame, the garden advances in fixed 1/60 s steps,
// and the renderer paints what is there. ?seed=N fixes the run; ?scene=cover|swarm|gameover|title
// stages a deterministic frame of the real game for a screenshot and does not start the loop.

import { FIELD, LIVES, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createGame, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './game.js';
import { ACTION_MUTE, ACTION_PAUSE, ACTION_PRIMARY, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';

const MAX_FRAME = 0.25;
const SCENES = new Set(['cover', 'swarm', 'gameover', 'title']);

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const scene = SCENES.has(params.get('scene') ?? '') ? params.get('scene') : null;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createAudio();
const game = createGame(seed, audio);
const renderer = createRenderer(canvas);

function announce(message) {
  if (status) status.textContent = message;
}

/** A screenshot scene: stage real entities, paint through the real renderer, then flag ready. */
function runScene(name) {
  game.stage(name);
  const clock = name === 'title' ? 2.6 : 3.2;
  function paint() {
    // A late resize clears the canvas, so redraw on resize and a few times after load as well as
    // on every animation frame. The staged state itself never changes.
    renderer.draw(game, clock);
  }
  renderer.draw(game, clock);
  window.__shotReady = true;
  document.documentElement.dataset.ready = '1';
  window.addEventListener('resize', paint);
  for (const delay of [60, 180, 400, 900, 1600]) window.setTimeout(paint, delay);
  requestAnimationFrame(function frame() {
    paint();
    requestAnimationFrame(frame);
  });
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();
  let lastScreen = null;
  let lastLives = LIVES;
  let lastWave = 1;
  let best = game.state.best;

  function unlockAudio() {
    audio.unlock();
  }
  window.addEventListener('pointerdown', unlockAudio);
  window.addEventListener('keydown', unlockAudio);

  function handleActions() {
    const actions = input.takeActions();
    const screen = game.state.screen;
    if (actions & ACTION_PRIMARY) game.primary();
    if (actions & ACTION_PAUSE && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED)) game.togglePause();
    if (actions & ACTION_RESTART && (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER)) {
      game.restart();
    }
    if (actions & ACTION_MUTE) game.toggleMute();
  }

  function watchState() {
    const state = game.state;
    if (state.screen !== lastScreen) {
      if (state.screen === SCREEN_PLAY) announce(`Playing. Wave ${state.wave}. ${state.lives} petals.`);
      else if (state.screen === SCREEN_PAUSED) announce('Paused.');
      else if (state.screen === SCREEN_OVER) announce(`The garden sleeps. Final score ${state.score}. Best ${state.best}.`);
      else if (state.screen === SCREEN_TITLE) announce('Petal and Fang. Move to aim, click to snap, let the bees pass.');
      lastScreen = state.screen;
    }
    if (state.lives !== lastLives) {
      if (state.lives < lastLives && state.lives > 0) announce(`${state.lives} petals left.`);
      lastLives = state.lives;
    }
    if (state.wave !== lastWave) {
      announce(`Wave ${state.wave}.`);
      lastWave = state.wave;
    }
    if (state.best !== best) best = state.best;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const pointer = input.pointer();
    if (pointer.moved) {
      const field = renderer.toField(pointer.x, pointer.y);
      game.setAim(field.x, field.y);
    }

    handleActions();

    if (game.state.screen !== SCREEN_PAUSED) {
      accumulator += dt;
      let steps = 0;
      while (accumulator >= STEP && steps < 10) {
        game.update(STEP);
        accumulator -= STEP;
        steps += 1;
      }
      if (steps === 10) accumulator = 0;
    } else {
      accumulator = 0;
    }

    renderer.draw(game, now / 1000);
    watchState();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state.screen === SCREEN_PLAY) game.togglePause();
  });
  window.addEventListener('blur', () => {
    if (game.state.screen === SCREEN_PLAY) game.togglePause();
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  announce('Petal and Fang. Move to aim, click or Space to snap, let the bees pass.');
  lastScreen = game.state.screen;
  renderer.draw(game, 0);
  requestAnimationFrame(frame);
}

if (scene) runScene(scene);
else runGame();

// Kept for debugging in a console without exporting anything the game needs.
window.__petalAndFang = { game, renderer, FIELD };
