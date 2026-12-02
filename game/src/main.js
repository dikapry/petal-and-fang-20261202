// main.js — boot and the loop. It owns the canvas, the clock, the keyboard mapping and the
// screenshot scenes; all the rules live in game.js and all the painting in render.js.

import { FIELD, SHOT_SCENES } from './config.js';
import { Input } from './input.js';
import { createAudio } from './audio.js';
import { createGame, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './game.js';
import { createRenderer } from './render.js';

const canvas = document.getElementById('stage');
const context = canvas.getContext('2d', { alpha: false });
const boot = document.getElementById('boot');

const params = new URLSearchParams(window.location.search);
const seed = Number.parseInt(params.get('seed') ?? '20261202', 10) || 20261202;
const shot = params.get('shot');
const staged = SHOT_SCENES.includes(shot ?? '');

const audio = createAudio();
const game = createGame(seed, audio);
const renderer = createRenderer();
const input = new Input(canvas);

/** A frozen clock for a staged screenshot: the frame must paint the same bytes every time. */
const STILL_CLOCK = 12.4;

function stageScene(name) {
  game.stage(name);
  if (name === 'cover') {
    game.state.aimX = 404;
    game.state.aimY = 452;
  } else if (name === 'swarm') {
    game.state.aimX = 778;
    game.state.aimY = 306;
  } else if (name === 'title') {
    game.state.aimX = FIELD.w / 2;
    game.state.aimY = 300;
  }
}

if (staged) stageScene(shot);

if (boot) boot.remove();

let last = performance.now();
let clock = staged ? STILL_CLOCK : 0;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;

  if (!staged) {
    clock += dt;
    game.update(dt);
    handleInput();
  }

  renderer.draw(context, game, staged ? STILL_CLOCK : clock);
  requestAnimationFrame(frame);
}

/** Reads this frame's pointer and key presses, in the order a player would make them. */
function handleInput() {
  if (input.moved) game.setAim(input.x, input.y);

  if (input.consumeKey('KeyM')) game.toggleMute();
  if (input.consumeKey('KeyP') || input.consumeKey('Escape')) game.togglePause();
  if (input.consumeKey('KeyR') && game.state.screen === SCREEN_OVER) game.restart();

  const snap = input.consumeSnap();
  const screen = game.state.screen;
  if (snap) {
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_PAUSED) {
      game.primary();
    } else if (screen === SCREEN_PLAY) {
      game.setAim(input.x, input.y);
      game.primary();
    }
  }
  input.endFrame();
}

window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
window.addEventListener('keydown', () => audio.unlock(), { once: true });

// A tiny read-only handle for local play-testing and screenshot tooling.
window.__petal = { game, renderer, input };

requestAnimationFrame(frame);
