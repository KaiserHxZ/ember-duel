// Keyboard and mouse input for Ember Duel. One job: turn raw key and
// pointer events into per-player control states with edge detection and
// input buffering, so a move pressed a few frames early still comes out.
// Player 1: WASD + F/G/H/J/T + E block. Player 2: arrows + K/L/O/P/U + M
// block (numpad 1-5 and 0 are aliases). Mouse drives the menus.

export const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
  crouch: ['KeyS'],
  block: ['KeyE'],
  jab: ['KeyF'],
  heavy: ['KeyG'],
  kick: ['KeyH'],
  special: ['KeyJ'],
  throw: ['KeyT'],
};

export const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  crouch: ['ArrowDown'],
  block: ['KeyM', 'ShiftRight', 'Numpad0'],
  jab: ['KeyK', 'Numpad1'],
  heavy: ['KeyL', 'Numpad2'],
  kick: ['KeyO', 'Numpad3'],
  special: ['KeyP', 'Numpad4'],
  throw: ['KeyU', 'Numpad5'],
};

const MOVE_KEY_ORDER = ['jab', 'heavy', 'kick', 'special', 'throw'];

export function createKeyboard() {
  return {
    down: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, clicked: false, down: false },
    attach(target) {
      target.addEventListener('keydown', (event) => {
        if (event.repeat) return;
        this.down.add(event.code);
        this.pressed.add(event.code);
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
          event.preventDefault();
        }
      });
      target.addEventListener('keyup', (event) => {
        this.down.delete(event.code);
      });
      target.addEventListener('blur', () => {
        this.down.clear();
        this.pressed.clear();
      });
    },
    attachMouse(canvas, toGameCoords) {
      canvas.addEventListener('pointermove', (event) => {
        const point = toGameCoords(event);
        this.mouse.x = point.x;
        this.mouse.y = point.y;
      });
      canvas.addEventListener('pointerdown', (event) => {
        const point = toGameCoords(event);
        this.mouse.x = point.x;
        this.mouse.y = point.y;
        this.mouse.down = true;
        this.mouse.clicked = true;
      });
      canvas.addEventListener('pointerup', () => {
        this.mouse.down = false;
      });
    },
    endStep() {
      this.pressed.clear();
      this.mouse.clicked = false;
    },
  };
}

function anyDown(keyboard, codes) {
  return codes.some((code) => keyboard.down.has(code));
}

function anyPressed(keyboard, codes) {
  return codes.some((code) => keyboard.pressed.has(code));
}

function firstPressedMove(keyboard, keys) {
  for (const kind of MOVE_KEY_ORDER) {
    if (anyPressed(keyboard, keys[kind])) return kind;
  }
  return null;
}

// The control state for one player for one fixed step. `move` is set
// only on the step its key goes down (`moveEdge`), so holding a key does
// not repeat the move; the buffer in combat.js keeps early presses.
export function playerControl(keyboard, keys, previous) {
  const left = anyDown(keyboard, keys.left);
  const right = anyDown(keyboard, keys.right);
  const move = firstPressedMove(keyboard, keys);
  const dashTap = anyPressed(keyboard, keys.left) || anyPressed(keyboard, keys.right);
  return {
    left,
    right,
    jump: anyDown(keyboard, keys.jump),
    crouch: anyDown(keyboard, keys.crouch),
    block: anyDown(keyboard, keys.block),
    move,
    moveEdge: move !== null,
    dashTap,
    jumpEdge: anyPressed(keyboard, keys.jump),
    held: previous,
  };
}

export function emptyControl() {
  return {
    left: false, right: false, jump: false, crouch: false, block: false,
    move: null, moveEdge: false, dashTap: false, jumpEdge: false,
  };
}

export const CONTROL_HELP = [
  { player: 'P1', move: 'A / D', jump: 'W', crouch: 'S', block: 'E (hold)', attacks: 'F jab · G heavy · H kick · J special · T throw' },
  { player: 'P2', move: '← / →', jump: '↑', crouch: '↓', block: 'M (hold)', attacks: 'K jab · L heavy · O kick · P special · U throw' },
];

export function describeControls() {
  return 'P1: A/D move, W jump, S crouch, E block, F/G/H/J/T attacks. P2: arrows move, M block, K/L/O/P/U attacks. Mouse: menus.';
}
