// EMBER CLASH — particles, projectiles and screen shake. Pure presentation:
// nothing here changes who wins, only how a hit feels.

import { ARENA } from './config.js';
const ARENA_LEFT = ARENA.left;
const ARENA_RIGHT = ARENA.right;

export class Particles {
  constructor() {
    this.list = [];
    this.shake = 0;       // remaining shake magnitude (px)
    this.shakeTime = 0;
    this.hitStop = 0;     // remaining freeze time (s) — the world honours it
    this.flash = 0;       // full-screen flash alpha for KO
  }

  burst(x, y, { count = 14, color = '#ffd166', speed = 420, size = 5, life = 0.45, gravity = 900, spread = Math.PI * 2 } = {}) {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.random() - 0.5) * spread + (spread === Math.PI * 2 ? Math.random() * Math.PI * 2 : 0);
      const v = speed * (0.4 + Math.random() * 0.8);
      this.list.push({
        kind: 'spark', x, y,
        vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 120,
        life: life * (0.6 + Math.random() * 0.7), maxLife: life,
        size: size * (0.6 + Math.random() * 0.8), color, gravity,
      });
    }
  }

  dust(x, y, count = 8) {
    for (let i = 0; i < count; i += 1) {
      this.list.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 6,
        vx: (Math.random() - 0.5) * 120, vy: -30 - Math.random() * 60,
        life: 0.5 + Math.random() * 0.3, maxLife: 0.8,
        size: 6 + Math.random() * 10, color: 'rgba(200,180,220,0.5)', gravity: -40,
      });
    }
  }

  ring(x, y, color = '#ffffff') {
    this.list.push({ kind: 'ring', x, y, life: 0.35, maxLife: 0.35, size: 10, color, vx: 0, vy: 0, gravity: 0 });
  }

  addShake(amount) { this.shake = Math.max(this.shake, amount); this.shakeTime = 0.25; }
  addHitStop(seconds) { this.hitStop = Math.max(this.hitStop, seconds); }
  addFlash(alpha) { this.flash = Math.max(this.flash, alpha); }

  update(dt) {
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      if (this.shakeTime <= 0) this.shake = 0;
    }
    if (this.hitStop > 0) this.hitStop -= dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.4);
    for (const p of this.list) {
      p.life -= dt;
      p.vy += (p.gravity || 0) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark') p.vx *= 0.98;
    }
    this.list = this.list.filter((p) => p.life > 0);
  }

  /** Current camera offset from shake (0,0 when calm). */
  offset() {
    if (this.shake <= 0) return { x: 0, y: 0 };
    const s = this.shake * (this.shakeTime / 0.25);
    return { x: (Math.random() - 0.5) * s, y: (Math.random() - 0.5) * s };
  }

  draw(ctx) {
    for (const p of this.list) {
      const t = Math.max(0, p.life / p.maxLife);
      if (p.kind === 'ring') {
        ctx.globalAlpha = t;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + (1 - t) * 70, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      } else if (p.kind === 'dust') {
        ctx.globalAlpha = t * 0.6;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.6 - t * 0.6), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = t;
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx));
        ctx.fillRect(-p.size, -p.size * 0.32, p.size * 2, p.size * 0.64);
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    }
  }
}

/** A special-move projectile: fireball or lightning bolt, drawn in render.js. */
export class Projectile {
  constructor(owner, def) {
    const spec = def.special;
    this.owner = owner;
    this.kind = spec.kind;
    this.color = spec.color;
    this.glow = spec.glow;
    this.speed = spec.speed;
    this.x = owner.x + owner.facing * (owner.width / 2 + 30);
    this.y = owner.y - owner.def.height * 0.62;
    this.vx = owner.facing * spec.speed;
    this.r = 22;
    this.alive = true;
    this.trail = 0;
  }

  box() {
    return { x: this.x - this.r, y: this.y - this.r, w: this.r * 2, h: this.r * 2, data: { damage: 10, hitstun: 18, blockstun: 12, push: 220, knockdown: false, launch: 0 }, owner: this.owner, projectile: true };
  }

  update(dt) {
    this.x += this.vx * dt;
    this.trail += dt;
    if (this.x < ARENA_LEFT || this.x > ARENA_RIGHT) this.alive = false;
  }
}
