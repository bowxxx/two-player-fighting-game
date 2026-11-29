// EMBER CLASH — boot and the game loop.
// The loop steps the world at a fixed 1/60s and draws every frame. With
// ?shot=menu|fight|special|ko in the URL it stages one deterministic frame
// (shots.js) and renders it once, for screenshots — no loop, no input.
// Everything else is keyboard + mouse play: Enter/click to fight, R to rematch.

import { STEP, VIEW } from './config.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { World, SCREEN_END } from './world.js';
import { drawWorld, END_REMATCH_BUTTON, TITLE_FIGHT_BUTTON, TITLE_MUTE_BUTTON } from './render.js';
import { ensureAudio, setMuted, isMuted, startMusic, sfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = new Input(canvas);
const world = new World();

input.onFirstGesture = () => {
  if (ensureAudio()) startMusic();
};

function pointIn(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function setStatus(text) {
  if (statusEl) statusEl.textContent = text;
}

/** Clicks on the menu / end screens. */
function handleClicks() {
  for (const click of input.takeClicks()) {
    if (world.phase === 'title') {
      if (pointIn(TITLE_FIGHT_BUTTON, click.x, click.y)) {
        world.startMatch();
        setStatus('Round 1. Ember versus Tempest. Fight!');
      } else if (pointIn(TITLE_MUTE_BUTTON, click.x, click.y)) {
        setMuted(!isMuted());
      }
    } else if (world.phase === 'matchEnd' && pointIn(END_REMATCH_BUTTON, click.x, click.y)) {
      world.startMatch();
      setStatus('Rematch. Round 1. Fight!');
    }
  }
}

function handleUiKeys() {
  if (input.ui('mute')) setMuted(!isMuted());
  if (world.phase === 'title' && input.ui('confirm')) {
    world.startMatch();
    setStatus('Round 1. Ember versus Tempest. Fight!');
  } else if (world.phase === 'matchEnd' && (input.ui('rematch') || input.ui('confirm'))) {
    world.startMatch();
    setStatus('Rematch. Round 1. Fight!');
  } else if (world.phase === 'fight' && input.ui('rematch')) {
    world.startMatch();
  }
}

// ---- screenshot mode: ?shot=menu|fight|special|ko -------------------------
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  const phase = stageShot(shotName, world);
  drawWorld(ctx, world, 0, false); // screenshots show sound on
  // Expose the staged state so the capture script can assert on it.
  window.__EMBER = { world, shot: shotName, phase, state: world.debugState() };
} else {
  // ---- live game loop ----------------------------------------------------
  let last = performance.now();
  let accumulator = 0;
  let elapsed = 0;

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += dt;
    handleClicks();
    handleUiKeys();
    while (accumulator >= STEP) {
      accumulator -= STEP;
      elapsed += STEP;
      world.step(STEP * world.timeScale, {
        p1: input.player(P1_KEYS),
        p2: input.player(P2_KEYS),
      });
      input.endFrame();
    }
    drawWorld(ctx, world, elapsed, isMuted());
    requestAnimationFrame(frame);
  }

  // Test/debug handle: the play-test script reads match state through this.
  window.__EMBER = {
    world,
    get state() { return world.debugState(); },
    get phase() { return world.phase; },
  };

  setStatus('Ember Clash loaded. Press Enter or click Fight to start.');
  requestAnimationFrame(frame);
}
