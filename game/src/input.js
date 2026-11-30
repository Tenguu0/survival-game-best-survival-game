// Emberfall Vale — keyboard and mouse input. Movement keys are read every frame;
// one-shot actions (gather, attack, eat, build, pause, restart) are queued and
// taken once by the loop, so a single press never fires twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_GATHER = 8;
export const ACTION_ATTACK = 16;
export const ACTION_EAT = 32;
export const ACTION_BUILD = 64;
export const ACTION_TORCH = 128;

const KEY_ACTIONS = {
  Space: ACTION_CONFIRM,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyR: ACTION_RESTART,
  KeyE: ACTION_GATHER,
  KeyF: ACTION_EAT,
  KeyB: ACTION_BUILD,
  KeyT: ACTION_TORCH,
};

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let mouse = { x: 0, y: 0, down: false, clicked: false };
  let numberKey = 0;

  function onKeyDown(event) {
    if (event.repeat) {
      held.add(event.code);
      return;
    }
    held.add(event.code);
    if (KEY_ACTIONS[event.code]) queued |= KEY_ACTIONS[event.code];
    if (event.code.startsWith('Digit')) numberKey = Number(event.code.slice(5));
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = event.clientX - rect.left;
    mouse.y = event.clientY - rect.top;
  }
  function onMouseDown(event) {
    onMouseMove(event);
    mouse.down = true;
    mouse.clicked = true;
    if (event.button === 0) queued |= ACTION_ATTACK;
  }
  function onMouseUp() {
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);

  return {
    /** Normalised WASD / arrow movement vector for this frame. */
    direction() {
      let x = 0;
      let y = 0;
      if (held.has('KeyA') || held.has('ArrowLeft')) x -= 1;
      if (held.has('KeyD') || held.has('ArrowRight')) x += 1;
      if (held.has('KeyW') || held.has('ArrowUp')) y -= 1;
      if (held.has('KeyS') || held.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) {
        x *= Math.SQRT1_2;
        y *= Math.SQRT1_2;
      }
      return { x, y };
    },
    gatherHeld() {
      return held.has('KeyE') || mouse.down;
    },
    takeActions() {
      const actions = queued;
      queued = 0;
      return actions;
    },
    takeNumberKey() {
      const n = numberKey;
      numberKey = 0;
      return n;
    },
    mouse() {
      return mouse;
    },
    consumeClick() {
      const c = mouse.clicked;
      mouse.clicked = false;
      return c;
    },
  };
}
