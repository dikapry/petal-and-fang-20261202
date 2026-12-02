// Keyboard and pointer input. Pointer position is read every frame for aiming; one-shot presses
// are queued as bit flags and taken once by the loop, so a press between frames never disappears
// and never fires twice. Space snaps and starts, R restarts, P pauses, M mutes.

export const ACTION_PRIMARY = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_MUTE = 8;

const PRIMARY_KEYS = new Set(['Space', 'Enter']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const RESTART_KEYS = new Set(['KeyR']);
const MUTE_KEYS = new Set(['KeyM']);

export function createInput(target) {
  let clientX = window.innerWidth / 2;
  let clientY = window.innerHeight * 0.28;
  let actions = 0;
  let pointerDown = false;
  let moved = false;

  function queue(action) {
    actions |= action;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (PRIMARY_KEYS.has(event.code) || PAUSE_KEYS.has(event.code)) event.preventDefault();
      return;
    }
    if (PRIMARY_KEYS.has(event.code)) {
      queue(ACTION_PRIMARY);
      event.preventDefault();
    } else if (PAUSE_KEYS.has(event.code)) {
      queue(ACTION_PAUSE);
      event.preventDefault();
    } else if (RESTART_KEYS.has(event.code)) {
      queue(ACTION_RESTART);
      event.preventDefault();
    } else if (MUTE_KEYS.has(event.code)) {
      queue(ACTION_MUTE);
      event.preventDefault();
    }
  });

  target.addEventListener('pointermove', (event) => {
    const rect = target.getBoundingClientRect();
    clientX = event.clientX;
    clientY = event.clientY;
    moved = true;
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      // The pointer left the canvas: keep the last aim rather than snapping to a corner.
      return;
    }
  });

  target.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    clientX = event.clientX;
    clientY = event.clientY;
    pointerDown = true;
    moved = true;
    queue(ACTION_PRIMARY);
    target.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  });

  window.addEventListener('pointerup', () => {
    pointerDown = false;
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The latest pointer position in client pixels; the renderer converts it to field coords. */
    pointer() {
      return { x: clientX, y: clientY, moved };
    },
    isPointerDown() {
      return pointerDown;
    },
  };
}
