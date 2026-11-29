// EMBER CLASH — the screenshot scenes behind ?shot=menu|fight|special|ko.
// Each scene plays the real rules forward from a fresh match with a scripted
// autopilot, so every frame is what a real game looks like — the same seed
// always gives the same frame. main.js renders exactly one frame after the
// staging and stops, so the capture is the staged frame, unedited.

import { STEP } from './config.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EMPTY = { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false };
const clone = (o) => ({ ...o });

/** A simple fighting autopilot: close the distance, then use the moveset. */
function autopilot(me, foe, rng, opts = {}) {
  const input = clone(EMPTY);
  if (me.state === 'attack' || me.state === 'hitstun' || me.state === 'blockstun' || me.state === 'down' || me.state === 'ko') return input;
  if (opts.passive) return input;
  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x;
  if (dist > 150) {
    input.left = !toward;
    input.right = toward;
    if (rng() < 0.015) input.up = true;
    return input;
  }
  // In range: pick a move. Kick out-ranges the jab; sweep punishes crouchers.
  const roll = rng();
  if (me.meter >= 50 && roll < 0.22) input.special = true;
  else if (roll < 0.45) input.jab = true;
  else if (roll < 0.75) input.kick = true;
  else if (roll < 0.85) { input.down = true; input.kick = true; }
  else if (roll < 0.92) input.up = true;
  else { input.left = me.facing === 1; input.right = me.facing === -1; } // hold back: block
  return input;
}

function simulate(world, seconds, driver) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) world.step(STEP, driver(i * STEP));
}

/**
 * Stage `world` into the named scene. 'menu' leaves the title screen as-is.
 * Returns the phase the capture will show (for the test harness to assert).
 */
export function stageShot(name, world) {
  if (!name || name === 'menu') return world.phase;
  const rng = mulberry32(name === 'ko' ? 7 : name === 'special' ? 21 : 42);
  world.startMatch();

  if (name === 'fight') {
    simulate(world, 1.5, () => ({ p1: clone(EMPTY), p2: clone(EMPTY) })); // intro
    simulate(world, 12, () => ({
      p1: autopilot(world.p1, world.p2, rng),
      p2: autopilot(world.p2, world.p1, rng, { passive: rng() < 0.25 }),
    }));
    if (world.phase !== 'fight') { // a round already ended: start the next one
      world.startRound();
      simulate(world, 1.5, () => ({ p1: clone(EMPTY), p2: clone(EMPTY) }));
      simulate(world, 4, () => ({
        p1: autopilot(world.p1, world.p2, rng),
        p2: autopilot(world.p2, world.p1, rng),
      }));
    }
    // Guarantee a readable hit moment: a real kick lands through the real path.
    // Keep both fighters alive so this stays a mid-round frame, not a KO.
    const p1 = world.p1, p2 = world.p2;
    if (p2.health <= 15) p2.health = 45;
    if (p1.health <= 15) p1.health = 45;
    p1.x = p2.x - 120 * (p2.x > p1.x ? 1 : -1);
    p1.x = Math.max(120, Math.min(1160, p1.x));
    p1.state = 'idle'; p1.move = null; p1.crouching = false; // staged frame: free to attack
    if (p1.onGround) p1.startAttack('kick');
    if (p1.state === 'attack') {
      const data = p1.moveData('kick');
      p1.moveFrame = data.startup; // first active frame
      const box = p1.attackBox();
      if (box) world.resolveHit(box, p2);
    }
    return world.phase;
  }

  if (name === 'special') {
    simulate(world, 1.5, () => ({ p1: clone(EMPTY), p2: clone(EMPTY) })); // intro
    const p1 = world.p1, p2 = world.p2;
    p1.meter = 100;
    p2.x = p1.x + 560;
    p2.x = Math.min(1160, p2.x);
    // P1 throws the fireball; P2 holds back to block.
    world.step(STEP, { p1: { ...clone(EMPTY), special: true }, p2: clone(EMPTY) });
    simulate(world, 0.5, () => ({
      p1: clone(EMPTY),
      p2: { ...clone(EMPTY), right: p2.facing === -1, left: p2.facing === 1 },
    }));
    return world.phase;
  }

  if (name === 'ko') {
    simulate(world, 1.5, () => ({ p1: clone(EMPTY), p2: clone(EMPTY) })); // intro
    // P1 hunts; P2 stands still. Up to 45 simulated seconds to land the KO.
    let koDone = false;
    for (let s = 0; s < 45 && !koDone; s += 1) {
      simulate(world, 1, () => ({
        p1: autopilot(world.p1, world.p2, rng),
        p2: clone(EMPTY),
      }));
      koDone = world.phase === 'roundEnd' || world.phase === 'matchEnd';
    }
    if (!koDone) {
      // Fallback, still through the real damage path: one uppercut finishes P2.
      const p1 = world.p1, p2 = world.p2;
      p2.health = 5;
      p1.x = p2.x - 110 * (p2.x > p1.x ? 1 : -1);
      p1.state = 'idle'; p1.move = null; p1.crouching = false;
      if (p1.onGround) p1.startAttack('uppercut');
      if (p1.state === 'attack') {
        const data = p1.moveData('uppercut');
        p1.moveFrame = data.startup;
        const box = p1.attackBox();
        if (box) world.resolveHit(box, p2);
      }
      world.step(STEP, { p1: clone(EMPTY), p2: clone(EMPTY) });
    }
    // Let the slow-mo KO breathe so the loser is down and the banner reads.
    simulate(world, 0.7, () => ({ p1: clone(EMPTY), p2: clone(EMPTY) }));
    return world.phase;
  }

  return world.phase;
}
