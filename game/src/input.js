// EMBER CLASH — keyboard and mouse input.
// Two players share one keyboard: P1 on WASD + F/G/H, P2 on arrows + K/L/;.
// Held keys are read every frame; pressed keys fire once per key-down (edge).
// Mouse clicks are reported as canvas coordinates for the menu buttons.

export const P1_KEYS = {
  left: ['KeyA'],
  right: ['KeyD'],
  up: ['KeyW'],
  down: ['KeyS'],
  jab: ['KeyF'],
  kick: ['KeyG'],
  special: ['KeyH'],
};

export const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  up: ['ArrowUp'],
  down: ['ArrowDown'],
  jab: ['KeyK', 'Numpad1'],
  kick: ['KeyL', 'Numpad2'],
  special: ['Semicolon', 'Numpad3'],
};

export const UI_KEYS = {
  confirm: ['Enter', 'Space'],
  rematch: ['KeyR'],
  mute: ['KeyM'],
  pause: ['KeyP', 'Escape'],
};

/** True while any of the codes in `list` is currently held down. */
function anyHeld(held, list) {
  for (const code of list) if (held.has(code)) return true;
  return false;
}

/** True when any of the codes in `list` was pressed since the last frame. */
function anyPressed(pressed, list) {
  for (const code of list) if (pressed.has(code)) return true;
  return false;
}

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();       // edges, consumed by endFrame()
    this.clicks = [];               // { x, y } in canvas pixels, consumed by takeClicks()
    this.onFirstGesture = null;     // called once, to unlock audio
    this._gestured = false;
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.held.add(event.code);
      this._gesture();
    });
    window.addEventListener('keyup', (event) => this.held.delete(event.code));
    window.addEventListener('blur', () => { this.held.clear(); this.pressed.clear(); });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.clicks.push({ x, y });
      this._gesture();
    });
  }

  _gesture() {
    if (this._gestured) return;
    this._gestured = true;
    if (this.onFirstGesture) this.onFirstGesture();
  }

  /** Per-player held state: { left, right, up, down } plus attack edges. */
  player(map) {
    return {
      left: anyHeld(this.held, map.left),
      right: anyHeld(this.held, map.right),
      up: anyHeld(this.held, map.up),
      down: anyHeld(this.held, map.down),
      jab: anyPressed(this.pressed, map.jab),
      kick: anyPressed(this.pressed, map.kick),
      special: anyPressed(this.pressed, map.special),
    };
  }

  ui(action) { return anyPressed(this.pressed, UI_KEYS[action]); }

  takeClicks() {
    const out = this.clicks;
    this.clicks = [];
    return out;
  }

  /** Call once per frame after the game has read the edges. */
  endFrame() { this.pressed.clear(); }
}
