// EMBER CLASH — one fighter: physics, states, moves and hit reactions.
// A fighter is a small state machine: idle / walk / jump / crouch / attack /
// hitstun / blockstun / down / ko / win. The match (world.js) owns health,
// rounds and the clock; this file owns how a body moves and fights.

import { ARENA, GRAVITY, GROUND_Y, JUMP_SPEED, MAX_HEALTH, MAX_METER, MOVES, SPECIAL_COST, STEP, WALK_SPEED } from './config.js';

const FRAME = STEP; // one animation/logic frame at 60fps

export class Fighter {
  constructor(def, slot) {
    this.def = def;
    this.slot = slot; // 0 = left player, 1 = right player
    this.reset(ARENA.left + 260 + slot * 700, slot === 0 ? 1 : -1);
    this.roundsWon = 0;
  }

  reset(x, facing) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.onGround = true;
    this.state = 'idle';
    this.stateTime = 0;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.move = null;
    this.moveFrame = 0;
    this.hasHit = false;
    this.blocking = false;
    this.crouching = false;
    this.hitFlash = 0;
    this.launched = false;
    this.walkCycle = Math.random() * 6;
    this.idleSeed = Math.random() * 10;
  }

  get width() { return this.def.width; }
  get height() { return this.def.height; }
  get alive() { return this.health > 0; }
  get busy() { return this.state === 'attack' || this.state === 'hitstun' || this.state === 'blockstun' || this.state === 'down' || this.state === 'ko'; }

  /** Move data for `id`, with this fighter's own range/damage tweaks applied. */
  moveData(id) {
    const base = MOVES[id];
    const mod = (this.def.moveMods && this.def.moveMods[id]) || {};
    return { ...base, ...mod };
  }

  /** The attack hitbox while a move is in its active frames, else null. */
  attackBox() {
    if (this.state !== 'attack' || !this.move) return null;
    const data = this.moveData(this.move);
    const frame = this.moveFrame;
    if (frame < data.startup || frame >= data.startup + data.active) return null;
    const front = this.x + this.facing * (this.width / 2);
    const reach = data.range;
    const top = this.move === 'uppercut' ? this.y - this.height - 30 : this.y - data.height;
    const boxHeight = this.move === 'uppercut' ? this.height + 30 : data.height;
    return {
      x: this.facing === 1 ? front : front - reach,
      y: top,
      w: reach,
      h: boxHeight,
      data,
      owner: this,
    };
  }

  /** The body hurtbox: smaller while crouching, none while down. */
  hurtBox() {
    if (this.state === 'down' || this.state === 'ko') return null;
    const h = this.crouching ? this.height * 0.62 : this.height;
    return { x: this.x - this.width / 2, y: this.y - h, w: this.width, h };
  }

  startAttack(id) {
    if (this.busy || !this.onGround) return false;
    if (id === 'special') {
      if (this.meter < SPECIAL_COST) return false;
      this.meter -= SPECIAL_COST;
    }
    this.move = id;
    this.moveFrame = 0;
    this.hasHit = false;
    this.state = 'attack';
    this.stateTime = 0;
    this.vx = 0;
    if (id === 'sweep') this.crouching = true;
    return true;
  }

  /** Resolve a hit from `attacker`'s move. Returns 'hit' | 'block' | 'none'. */
  takeHit(box) {
    if (!this.alive || this.state === 'ko' || this.state === 'down') return 'none';
    const data = box.data;
    const blocked = this.blocking && this.onGround;
    if (blocked) {
      this.health = Math.max(1, this.health - 1); // chip damage, never a KO
      this.state = 'blockstun';
      this.stateTime = 0;
      this.blockstunFrames = data.blockstun;
      this.vx = box.owner.facing * 140;
      this.meter = Math.min(MAX_METER, this.meter + 4);
      this.hitFlash = 0.08;
      return 'block';
    }
    this.health = Math.max(0, this.health - data.damage);
    this.hitFlash = 0.14;
    this.meter = Math.min(MAX_METER, this.meter + 4);
    if (this.health <= 0) {
      this.state = 'ko';
      this.stateTime = 0;
      this.vy = -420;
      this.vx = box.owner.facing * 320;
      this.onGround = false;
      this.launched = true;
      return 'hit';
    }
    if (data.knockdown) {
      this.state = 'down';
      this.stateTime = 0;
      this.vx = box.owner.facing * 380;
      this.vy = -260;
      this.onGround = false;
      return 'hit';
    }
    this.state = 'hitstun';
    this.stateTime = 0;
    this.hitstunFrames = data.hitstun;
    this.vx = box.owner.facing * data.push * 0.6;
    if (data.launch > 0) {
      this.vy = -data.launch;
      this.onGround = false;
      this.launched = true;
    }
    return 'hit';
  }

  /** One fixed step of the fighter's own state machine. */
  update(dt, input, opponent) {
    this.stateTime += dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    const toward = opponent.x > this.x ? 1 : -1;
    this.facing = toward;

    switch (this.state) {
      case 'attack': {
        this.moveFrame += 1;
        const data = this.moveData(this.move);
        const total = data.startup + data.active + data.recovery;
        // A little forward drift on lunging moves.
        if (this.moveFrame <= data.startup + data.active) this.vx = this.facing * (this.move === 'kick' ? 60 : this.move === 'sweep' ? 90 : 20);
        else this.vx = 0;
        if (this.moveFrame >= total) {
          this.state = 'idle';
          this.move = null;
          this.crouching = false;
        }
        break;
      }
      case 'hitstun': {
        this.vx *= 0.86;
        if (this.onGround && this.stateTime >= this.hitstunFrames * FRAME) this.state = 'idle';
        break;
      }
      case 'blockstun': {
        this.vx *= 0.86;
        if (this.stateTime >= this.blockstunFrames * FRAME) this.state = 'idle';
        break;
      }
      case 'down': {
        this.vx *= 0.9;
        if (this.onGround && this.stateTime > 0.85) { this.state = 'idle'; this.launched = false; }
        break;
      }
      case 'ko': {
        this.vx *= 0.92;
        break;
      }
      case 'win': {
        this.vx = 0;
        break;
      }
      default: {
        // idle / walk / jump / crouch — read the player's input.
        this.crouching = Boolean(input.down) && this.onGround;
        const away = input.left && this.facing === 1 || input.right && this.facing === -1;
        this.blocking = Boolean(away) && this.onGround && !this.crouching;
        if (!this.onGround) {
          this.state = 'jump';
        } else if (this.crouching) {
          this.state = 'crouch';
          this.vx = 0;
        } else if (input.left || input.right) {
          this.state = 'walk';
          const dir = input.left ? -1 : 1;
          this.vx = dir * (this.def.walkSpeed || WALK_SPEED);
          this.walkCycle += dt * 11;
        } else {
          this.state = 'idle';
          this.vx = 0;
        }
        if (input.up && this.onGround) {
          this.vy = -(this.def.jumpSpeed || JUMP_SPEED);
          this.onGround = false;
          this.state = 'jump';
          this.crouching = false;
          this.blocking = false;
        }
        if (input.jab) this.startAttack('jab');
        else if (input.kick) this.startAttack(this.crouching ? 'sweep' : (input.up ? 'uppercut' : 'kick'));
        else if (input.special) this.startAttack('special');
        break;
      }
    }

    // Gravity and floor.
    if (!this.onGround) {
      this.vy += GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') this.state = 'idle';
        if (this.state === 'down') this.stateTime = Math.max(this.stateTime, 0.6);
      }
    }
    // Horizontal motion, clamped to the arena; fighters cannot pass through each other.
    this.x += this.vx * dt;
    const half = this.width / 2;
    this.x = Math.max(ARENA.left + half, Math.min(ARENA.right - half, this.x));
    const minGap = (this.width + opponent.width) / 2 + 4;
    if (this.onGround && opponent.onGround && Math.abs(this.x - opponent.x) < minGap && this.state !== 'ko' && opponent.state !== 'ko') {
      const push = (minGap - Math.abs(this.x - opponent.x)) / 2;
      const dir = this.x < opponent.x ? -1 : 1;
      this.x += dir * push;
      opponent.x -= dir * push;
      this.x = Math.max(ARENA.left + half, Math.min(ARENA.right - half, this.x));
    }
  }
}
