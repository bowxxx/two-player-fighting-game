// EMBER CLASH — the match: screens, rounds, the clock, hit resolution and KO.
// Screens: title -> intro ("ROUND 1 — FIGHT!") -> fight -> roundEnd -> intro...
// -> matchEnd (winner + rematch). The world steps at a fixed 1/60s and never
// reads the DOM; render.js draws whatever state this file holds.

import { ARENA, FIGHTERS, GROUND_Y, MAX_HEALTH, MAX_METER, ROUNDS_TO_WIN, ROUND_TIME, STEP } from './config.js';
import { Fighter } from './fighter.js';
import { Particles, Projectile } from './particles.js';
import { sfx } from './audio.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_END = 'end';

function boxesOverlap(a, b) {
  return a && b && a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class World {
  constructor() {
    this.particles = new Particles();
    this.projectiles = [];
    this.screen = SCREEN_TITLE;
    this.phase = 'title';       // title | intro | fight | roundEnd | matchEnd
    this.phaseTime = 0;
    this.round = 1;
    this.timeLeft = ROUND_TIME;
    this.winner = null;        // Fighter that won the match
    this.roundWinner = null;   // Fighter that won the current round
    this.announce = '';        // big centre text ("ROUND 1", "FIGHT!", "K.O.!")
    this.announceSub = '';
    this.timeScale = 1;         // slow-mo on KO
    this.slowTimer = 0;
    this.p1 = new Fighter(FIGHTERS.ember, 0);
    this.p2 = new Fighter(FIGHTERS.tempest, 1);
    this.setAnnounce('EMBER CLASH', 'Click FIGHT or press Enter — first to 2 rounds takes the roof');
  }

  setAnnounce(text, sub = '') { this.announce = text; this.announceSub = sub; }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
    sfx.select();
  }

  startRound() {
    this.projectiles = [];
    this.p1.reset(ARENA.left + 260, 1);
    this.p2.reset(ARENA.right - 260, -1);
    this.timeLeft = ROUND_TIME;
    this.phase = 'intro';
    this.phaseTime = 0;
    this.roundWinner = null;
    this.timeScale = 1;
    this.setAnnounce(`ROUND ${this.round}`, `${this.p1.def.name}  vs  ${this.p2.def.name}`);
    sfx.bell();
  }

  endRound(winner, reason) {
    this.roundWinner = winner;
    winner.roundsWon += 1;
    winner.state = 'win';
    winner.stateTime = 0;
    this.phase = 'roundEnd';
    this.phaseTime = 0;
    this.timeScale = 0.25;
    this.slowTimer = 0.9;
    this.particles.addFlash(0.5);
    this.particles.addShake(14);
    this.particles.ring(winner.x, winner.y - 90, winner.def.accent);
    this.setAnnounce(reason === 'time' ? 'TIME UP!' : 'K.O.!', `${winner.def.name} takes Round ${this.round}`);
    sfx.ko();
    sfx.roundWin();
  }

  endMatch() {
    this.phase = 'matchEnd';
    this.phaseTime = 0;
    this.screen = SCREEN_END;
    this.winner = this.roundWinner;
    this.timeScale = 1;
    // No centre announcement here: drawEnd owns the whole winner screen, and
    // a leftover "X WINS!" banner would print twice over it.
    this.setAnnounce('', '');
  }

  /** Resolve one attack box against the other fighter. */
  resolveHit(box, defender) {
    const result = defender.takeHit(box);
    if (result === 'none') return;
    const hx = box.owner.facing === 1 ? box.x + box.w : box.x;
    const hy = box.y + box.h * 0.5;
    if (result === 'block') {
      this.particles.burst(hx, hy, { count: 8, color: '#9fd8ff', speed: 260, size: 4, life: 0.3 });
      this.particles.addShake(2);
      sfx.block();
    } else {
      const color = box.projectile ? box.owner.def.special.glow : '#ffd166';
      this.particles.burst(hx, hy, { count: box.data.damage >= 10 ? 22 : 14, color, speed: 480, size: 5, life: 0.5 });
      this.particles.ring(hx, hy, '#ffffff');
      this.particles.addShake(box.data.shake || 3);
      this.particles.addHitStop((box.data.stop || 3) / 60);
      box.owner.meter = Math.min(MAX_METER, box.owner.meter + (box.data.meter || 6));
      sfx.hit();
    }
    if (box.projectile) {
      const proj = this.projectiles.find((p) => p.owner === box.owner && p.alive);
      if (proj) proj.alive = false;
    }
  }

  /** One fixed step. `inputs` is { p1, p2 } from input.js (or a scripted driver). */
  step(dt, inputs) {
    this.phaseTime += dt;
    this.particles.update(dt);
    if (this.slowTimer > 0) {
      this.slowTimer -= dt;
      if (this.slowTimer <= 0) this.timeScale = 1;
    }
    if (this.particles.hitStop > 0) return; // hit-stop freezes the world, particles keep going

    switch (this.phase) {
      case 'title':
        // Idle animation on the title screen: fighters shadow-box in place.
        this.p1.update(dt, { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false }, this.p2);
        this.p2.update(dt, { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false }, this.p1);
        break;
      case 'intro':
        if (this.phaseTime > 0.55 && this.phaseTime < 1.35) this.setAnnounce('FIGHT!', '');
        if (this.phaseTime >= 1.35) { this.phase = 'fight'; this.setAnnounce('', ''); }
        break;
      case 'fight': {
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        this.p1.update(dt, inputs.p1, this.p2);
        this.p2.update(dt, inputs.p2, this.p1);
        this.spawnSpecials();
        this.updateProjectiles(dt);
        this.checkHits();
        // Round end: KO or time.
        if (!this.p1.alive) this.finishRound(this.p2, 'ko');
        else if (!this.p2.alive) this.finishRound(this.p1, 'ko');
        else if (this.timeLeft <= 0) {
          const winner = this.p1.health === this.p2.health ? null : (this.p1.health > this.p2.health ? this.p1 : this.p2);
          if (winner) this.finishRound(winner, 'time');
          else { // exact draw: both take the round, replay it
            this.setAnnounce('DRAW!', 'Nobody takes the round — fight it again');
            this.phase = 'roundEnd';
            this.phaseTime = 0;
            this.roundWinner = null;
          }
        }
        break;
      }
      case 'roundEnd': {
        this.p1.update(dt, { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false }, this.p2);
        this.p2.update(dt, { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false }, this.p1);
        this.updateProjectiles(dt);
        if (this.phaseTime >= 2.4) {
          if (this.roundWinner && this.roundWinner.roundsWon >= ROUNDS_TO_WIN) this.endMatch();
          else if (this.roundWinner) { this.round += 1; this.startRound(); }
          else this.startRound(); // draw: replay the same round number
        }
        break;
      }
      case 'matchEnd': {
        this.p1.update(dt, { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false }, this.p2);
        this.p2.update(dt, { left: false, right: false, up: false, down: false, jab: false, kick: false, special: false }, this.p1);
        break;
      }
    }
  }

  finishRound(winner, reason) {
    // A KO already set the loser to state 'ko'; a time win leaves both standing.
    if (reason === 'ko') {
      const loser = winner === this.p1 ? this.p2 : this.p1;
      if (loser.state !== 'ko') { loser.state = 'ko'; loser.stateTime = 0; }
    }
    this.endRound(winner, reason);
  }

  /** A fighter that just started a special spawns its projectile at the right frame. */
  spawnSpecials() {
    for (const f of [this.p1, this.p2]) {
      if (f.state === 'attack' && f.move === 'special' && !f.specialSpawned) {
        const data = f.moveData('special');
        if (f.moveFrame >= data.startup) {
          f.specialSpawned = true;
          this.projectiles.push(new Projectile(f, f.def));
          if (f.def.special.kind === 'fireball') sfx.fireball();
          else sfx.bolt();
          this.particles.burst(f.x + f.facing * 60, f.y - 90, { count: 10, color: f.def.special.glow, speed: 200, size: 4, life: 0.35 });
        }
      }
      if (f.state !== 'attack') f.specialSpawned = false;
    }
  }

  updateProjectiles(dt) {
    for (const proj of this.projectiles) {
      proj.update(dt);
      if (Math.random() < 0.5) {
        this.particles.list.push({
          kind: 'spark', x: proj.x - proj.vx * 0.02, y: proj.y + (Math.random() - 0.5) * 20,
          vx: -proj.vx * 0.1, vy: (Math.random() - 0.5) * 40,
          life: 0.25, maxLife: 0.25, size: 3, color: proj.glow, gravity: 0,
        });
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.alive);
  }

  checkHits() {
    // Melee attacks: each attack can land once.
    for (const [attacker, defender] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      if (attacker.state === 'attack' && attacker.move !== 'special' && !attacker.hasHit) {
        const box = attacker.attackBox();
        if (box && boxesOverlap(box, defender.hurtBox())) {
          attacker.hasHit = true;
          this.resolveHit(box, defender);
        }
      }
    }
    // Projectiles vs the other fighter.
    for (const proj of this.projectiles) {
      if (!proj.alive) continue;
      const defender = proj.owner === this.p1 ? this.p2 : this.p1;
      if (boxesOverlap(proj.box(), defender.hurtBox())) {
        this.resolveHit(proj.box(), defender);
        proj.alive = false;
      }
    }
  }

  /** Expose the match state for the test harness (window.__EMBER in main.js). */
  debugState() {
    return {
      phase: this.phase,
      round: this.round,
      timeLeft: Math.round(this.timeLeft * 10) / 10,
      p1: { health: this.p1.health, meter: Math.round(this.p1.meter), rounds: this.p1.roundsWon, state: this.p1.state, x: Math.round(this.p1.x) },
      p2: { health: this.p2.health, meter: Math.round(this.p2.meter), rounds: this.p2.roundsWon, state: this.p2.state, x: Math.round(this.p2.x) },
      projectiles: this.projectiles.length,
    };
  }
}
