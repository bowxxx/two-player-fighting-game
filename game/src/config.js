// EMBER CLASH — tuning constants and the two original fighters.
// All art is drawn in code (render.js); all sound is synthesized (audio.js).
// No network request, no external asset, no copied character.

export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 606;          // top of the rooftop floor, in canvas pixels
export const ARENA = { left: 70, right: 1210 };
export const GRAVITY = 2600;          // px / s^2
export const WALK_SPEED = 330;
export const DASH_SPEED = 780;
export const JUMP_SPEED = 980;
export const ROUND_TIME = 60;         // seconds on the clock
export const ROUNDS_TO_WIN = 2;       // best of 3
export const MAX_HEALTH = 100;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;
export const STEP = 1 / 60;           // fixed simulation step

/** A move's frame data. All times in frames at 60fps; ranges in pixels from the fighter's centre. */
export const MOVES = {
  jab:       { name: 'Ember Jab',    startup: 5,  active: 4,  recovery: 9,  range: 92,  height: 46, damage: 5,  hitstun: 14, blockstun: 8,  push: 90,  meter: 7,  shake: 2, stop: 3, launch: 0, knockdown: false },
  kick:      { name: 'Roundhouse',   startup: 10, active: 5,  recovery: 15, range: 132, height: 52, damage: 8,  hitstun: 18, blockstun: 11, push: 170, meter: 9,  shake: 4, stop: 5, launch: 0, knockdown: false },
  sweep:     { name: 'Low Sweep',    startup: 12, active: 6,  recovery: 19, range: 138, height: 34, damage: 9,  hitstun: 20, blockstun: 12, push: 200, meter: 10, shake: 4, stop: 5, launch: 0, knockdown: true  },
  uppercut:  { name: 'Rising Upper', startup: 8,  active: 6,  recovery: 22, range: 96,  height: 96, damage: 12, hitstun: 22, blockstun: 13, push: 240, meter: 12, shake: 6, stop: 7, launch: 620, knockdown: false },
  special:   { name: 'Fireball',     startup: 14, active: 2,  recovery: 24, range: 70,  height: 60, damage: 10, hitstun: 18, blockstun: 12, push: 220, meter: 0,  shake: 5, stop: 6, launch: 0, knockdown: false },
};

/** P2's special is a lightning bolt: same frame data, different look, speed and name. */
export const MOVES_P2_SPECIAL = {
  ...MOVES.special,
  name: 'Storm Bolt',
};

/**
 * Fighter definitions. Silhouette, palette and moveset are what make the two
 * fighters read differently at a glance: Ember is short, wide and close-range;
 * Tempest is tall, slim and long-legged, and her kick out-ranges his jab.
 */
export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    fullName: 'Kira "Ember" Sol',
    title: 'The Forge Brawler',
    color: '#ff5a1e',        // flame orange
    colorDark: '#b3270a',
    accent: '#ffd166',       // ember gold
    skin: '#e8a06a',
    height: 148,
    width: 62,
    walkSpeed: 330,
    jumpSpeed: 980,
    // Ember's kick is a touch shorter but his uppercut hits harder.
    moveMods: { kick: { range: 124, damage: 9 }, uppercut: { damage: 13 } },
    special: { kind: 'fireball', speed: 640, color: '#ff7a1e', glow: '#ffd166', name: 'Inferno Bolt' },
    blurb: 'A blacksmith who fights like the forge: close, hot and relentless. Her fireball travels fast but straight.',
  },
  tempest: {
    id: 'tempest',
    name: 'TEMPEST',
    fullName: 'Nix "Tempest" Vale',
    title: 'The Storm Duelist',
    color: '#22b8e6',        // storm cyan
    colorDark: '#0a5e8a',
    accent: '#b8f3ff',       // lightning white
    skin: '#f2c9a0',
    height: 168,
    width: 52,
    walkSpeed: 352,
    jumpSpeed: 1020,
    // Tempest's legs are longer: her kick and sweep out-range Ember's.
    moveMods: { kick: { range: 146, damage: 8 }, sweep: { range: 150 } },
    special: { kind: 'bolt', speed: 820, color: '#7fe3ff', glow: '#ffffff', name: 'Storm Bolt' },
    blurb: 'A sky-pirate duelist who never stands still. Her lightning bolt is the fastest projectile in the game.',
  },
};

/** The stage: a rooftop arena above a dusk city, "The Skyforge Roof". */
export const STAGE = {
  name: 'THE SKYFORGE ROOF',
  skyTop: '#1b0f38',
  skyMid: '#5b2350',
  skyLow: '#c94b2e',
  sunColor: '#ffb347',
  floorTop: '#3a2b52',
  floorFront: '#241733',
  neon: '#ff5a1e',
  neon2: '#22b8e6',
};
