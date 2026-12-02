// input.js — mouse aim, click-to-snap, and the handful of keys the cabinet needs.
// Pointer coordinates are mapped into the game's own 1280x720 space, so the page can letterbox freely.

import { FIELD } from './config.js';
import { clamp } from './utils.js';

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.x = FIELD.width * 0.5;
    this.y = FIELD.height * 0.45;
    this.moved = false;
    this.down = false;
    this.pressed = false; // a snap was asked for this frame
    this.keys = new Set();
    this.keyPressed = new Set();
    this.started = false;

    canvas.addEventListener('pointermove', (e) => this.pointTo(e));
    canvas.addEventListener('pointerdown', (e) => {
      this.pointTo(e);
      this.down = true;
      this.pressed = true;
      this.started = true;
      canvas.focus?.();
      e.preventDefault();
    });
    window.addEventListener('pointerup', () => {
      this.down = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('keydown', (e) => {
      if (e.repeat) {
        if (e.code === 'Space') e.preventDefault();
        return;
      }
      this.started = true;
      this.keys.add(e.code);
      this.keyPressed.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.code === 'Space') this.pressed = true;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.down = false;
    });
  }

  pointTo(e) {
    const r = this.canvas.getBoundingClientRect();
    const sx = FIELD.width / (r.width || FIELD.width);
    const sy = FIELD.height / (r.height || FIELD.height);
    this.x = clamp((e.clientX - r.left) * sx, 0, FIELD.width);
    this.y = clamp((e.clientY - r.top) * sy, 0, FIELD.height);
    this.moved = true;
  }

  /** True once per physical press: the snap trigger used by the game loop. */
  consumeSnap() {
    const v = this.pressed;
    this.pressed = false;
    return v;
  }

  key(code) {
    return this.keys.has(code);
  }

  /** True once per key-down, for restarts and one-shot toggles. */
  consumeKey(code) {
    if (this.keyPressed.has(code)) {
      this.keyPressed.delete(code);
      return true;
    }
    return false;
  }

  endFrame() {
    this.keyPressed.clear();
    this.pressed = false;
    this.moved = false;
  }
}
