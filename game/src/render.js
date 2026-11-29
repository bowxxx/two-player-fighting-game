// EMBER CLASH — everything the player sees, drawn on one canvas.
// The stage is a dusk rooftop ("The Skyforge Roof"); both fighters are drawn
// procedurally from their definitions in config.js — no image files, no fonts
// from the network, only canvas paths and the system sans-serif stack.

import { ARENA, FIGHTERS, GROUND_Y, MAX_HEALTH, MAX_METER, ROUND_TIME, STAGE, VIEW } from './config.js';

export const TITLE_FIGHT_BUTTON = { x: 490, y: 566, w: 300, h: 66 };
export const END_REMATCH_BUTTON = { x: 490, y: 560, w: 300, h: 66 };
export const TITLE_MUTE_BUTTON = { x: 1180, y: 18, w: 82, h: 34 };

let cloudSeed = 0;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** The dusk sky, sun, parallax towers, drifting clouds and the rooftop floor. */
function drawStage(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.55, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 4);

  // Low sun with a warm halo.
  const sunX = 640, sunY = 470, sunR = 74;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  halo.addColorStop(0, 'rgba(255,179,71,0.55)');
  halo.addColorStop(1, 'rgba(255,179,71,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.fillStyle = STAGE.sunColor;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();

  // Far towers (slow parallax) and near towers (faster).
  drawTowers(ctx, 0.25, '#2c1747', 90, 300);
  drawTowers(ctx, 0.5, '#3a1e52', 130, 420);
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,170,140,0.16)';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 317 + time * (6 + i * 2)) % 1500) - 110;
    const cy = 90 + i * 46;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 90 + i * 12, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rooftop floor.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW.height);
  floor.addColorStop(0, STAGE.floorTop);
  floor.addColorStop(1, STAGE.floorFront);
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
  // Neon edge strip and floor perspective lines.
  ctx.fillStyle = STAGE.neon;
  ctx.fillRect(0, GROUND_Y, VIEW.width, 4);
  ctx.fillStyle = 'rgba(34,184,230,0.55)';
  ctx.fillRect(0, GROUND_Y + 4, VIEW.width, 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const x = 80 + i * 140;
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 6);
    ctx.lineTo(x - 60 + i * 14, VIEW.height);
    ctx.stroke();
  }
  // Braziers at both ends, flames flickering.
  drawBrazier(ctx, 52, time);
  drawBrazier(ctx, VIEW.width - 52, time);
  // Arena bounds, faint.
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.moveTo(ARENA.left, GROUND_Y - 220);
  ctx.lineTo(ARENA.left, GROUND_Y);
  ctx.moveTo(ARENA.right, GROUND_Y - 220);
  ctx.lineTo(ARENA.right, GROUND_Y);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawTowers(ctx, parallax, color, baseH, topY) {
  ctx.fillStyle = color;
  const offset = (cloudSeed * parallax) % 200;
  for (let i = 0; i < 12; i += 1) {
    const w = 46 + ((i * 53) % 60);
    const x = i * 118 - offset;
    const h = baseH + ((i * 37) % 130);
    ctx.fillRect(x, topY - h + 160, w, h);
    // Lit windows.
    ctx.fillStyle = 'rgba(255,200,110,0.35)';
    for (let wy = 0; wy < 4; wy += 1) {
      for (let wx = 0; wx < 2; wx += 1) {
        if ((i + wy + wx) % 3 === 0) ctx.fillRect(x + 8 + wx * 20, topY - h + 180 + wy * 30, 8, 12);
      }
    }
    ctx.fillStyle = color;
  }
}

function drawBrazier(ctx, x, time) {
  ctx.fillStyle = '#1a1226';
  ctx.beginPath();
  ctx.moveTo(x - 16, GROUND_Y);
  ctx.lineTo(x - 9, GROUND_Y - 42);
  ctx.lineTo(x + 9, GROUND_Y - 42);
  ctx.lineTo(x + 16, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  const flick = Math.sin(time * 9 + x) * 4;
  const flame = ctx.createLinearGradient(0, GROUND_Y - 78, 0, GROUND_Y - 40);
  flame.addColorStop(0, '#ffe08a');
  flame.addColorStop(0.5, '#ff7a1e');
  flame.addColorStop(1, 'rgba(255,90,30,0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(x - 10, GROUND_Y - 40);
  ctx.quadraticCurveTo(x - 14, GROUND_Y - 62, x + flick * 0.4, GROUND_Y - 78 - Math.abs(flick));
  ctx.quadraticCurveTo(x + 14, GROUND_Y - 62, x + 10, GROUND_Y - 40);
  ctx.closePath();
  ctx.fill();
}

/** One fighter, drawn procedurally. Poses are driven by state + move frame. */
function drawFighter(ctx, f, time) {
  const def = f.def;
  const h = def.height;
  const flash = f.hitFlash > 0;
  ctx.save();
  ctx.translate(f.x, f.y);
  // Ground shadow.
  const airH = Math.max(0, GROUND_Y - f.y);
  ctx.fillStyle = `rgba(0,0,0,${0.35 * Math.max(0, 1 - airH / 300)})`;
  ctx.beginPath();
  ctx.ellipse(0, GROUND_Y - f.y + 6, 52 * Math.max(0.4, 1 - airH / 500), 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale(f.facing, 1);
  if (f.state === 'ko' || f.state === 'down') {
    // Lying flat on the roof, head toward the attacker.
    ctx.rotate(-Math.PI / 2 * 0.94);
    ctx.translate(0, -14);
  }
  const bob = f.state === 'idle' ? Math.sin(time * 3 + f.idleSeed) * 2.5 : 0;
  const crouch = f.crouching || f.state === 'crouch' ? 0.62 : 1;
  const hipY = -h * 0.52 * crouch + bob;
  const shoulderY = -h * 0.86 * crouch + bob;
  const headY = -h * 0.94 * crouch + bob;
  const main = flash ? '#ffffff' : def.color;
  const dark = flash ? '#dddddd' : def.colorDark;
  const skin = flash ? '#ffffff' : def.skin;

  // Legs.
  const walk = f.state === 'walk' ? Math.sin(f.walkCycle) * 16 : 0;
  const legSpread = f.state === 'attack' && f.move === 'sweep' ? 34 : 12;
  limb(ctx, 0, hipY, -legSpread + walk * 0.4, 0, 13, dark);
  limb(ctx, 0, hipY, legSpread - walk * 0.4, 0, 13, main);
  // Sweep: the low leg shoots forward.
  if (f.state === 'attack' && f.move === 'sweep') {
    limb(ctx, 0, hipY, 74, -6, 14, main);
  }
  // Torso: a broad trapezoid, Ember wide, Tempest slim.
  const torsoW = def.id === 'ember' ? 46 : 34;
  ctx.fillStyle = main;
  ctx.beginPath();
  ctx.moveTo(-torsoW / 2, hipY);
  ctx.lineTo(-torsoW / 2 + 4, shoulderY);
  ctx.lineTo(torsoW / 2 - 4, shoulderY);
  ctx.lineTo(torsoW / 2, hipY);
  ctx.closePath();
  ctx.fill();
  // Belt / sash.
  ctx.fillStyle = def.accent;
  ctx.fillRect(-torsoW / 2, hipY - 8, torsoW, 6);
  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(6, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  // Hair / headgear: Ember's flame spikes, Tempest's swept crest + headband.
  ctx.fillStyle = flash ? '#ffffff' : def.color;
  if (def.id === 'ember') {
    ctx.beginPath();
    ctx.moveTo(-8, headY - 8);
    ctx.lineTo(-2, headY - 30);
    ctx.lineTo(4, headY - 14);
    ctx.lineTo(12, headY - 32);
    ctx.lineTo(18, headY - 12);
    ctx.lineTo(22, headY - 4);
    ctx.lineTo(6, headY - 2);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-10, headY - 6);
    ctx.quadraticCurveTo(-26, headY - 26, -6, headY - 18);
    ctx.quadraticCurveTo(14, headY - 22, 20, headY - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.fillRect(-9, headY - 12, 30, 4);
    // Tempest's scarf streams behind her.
    const wave = Math.sin(time * 6 + f.idleSeed) * 6;
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-6, shoulderY + 4);
    ctx.quadraticCurveTo(-34, shoulderY + 10 + wave, -52, shoulderY + 2 - wave);
    ctx.stroke();
  }
  // Eyes: a determined slit.
  ctx.fillStyle = '#14090a';
  ctx.fillRect(10, headY - 3, 6, 2.5);

  // Arms — the pose tells the move.
  const armY = shoulderY + 6;
  if (f.state === 'attack' && f.move) {
    const data = f.moveData(f.move);
    const prog = Math.min(1, Math.max(0, (f.moveFrame - data.startup * 0.4) / (data.startup + data.active)));
    const ext = 26 + prog * (f.moveData(f.move).range * 0.62);
    if (f.move === 'jab') {
      limb(ctx, 0, armY, ext, armY + 2, 12, skin);
      ctx.fillStyle = def.accent;
      ctx.beginPath(); ctx.arc(ext + 6, armY + 2, 8, 0, Math.PI * 2); ctx.fill();
      limb(ctx, 0, armY + 4, -8, armY + 20, 11, dark);
    } else if (f.move === 'kick') {
      limb(ctx, 0, hipY, ext + 16, -h * 0.42, 14, main);
      limb(ctx, 0, armY, -10, armY + 18, 11, skin);
      limb(ctx, 0, armY, -16, armY - 6, 11, dark);
    } else if (f.move === 'sweep') {
      limb(ctx, 0, armY, -14, armY + 22, 11, skin);
      limb(ctx, 0, armY, 10, armY + 24, 11, dark);
    } else if (f.move === 'uppercut') {
      const up = -h * 0.5 - prog * 46;
      limb(ctx, 0, armY, 18, armY + up, 13, skin);
      ctx.fillStyle = def.accent;
      ctx.beginPath(); ctx.arc(20, armY + up - 4, 9, 0, Math.PI * 2); ctx.fill();
      limb(ctx, 0, armY, -12, armY + 20, 11, dark);
    } else if (f.move === 'special') {
      // Both palms forward, charging the projectile.
      limb(ctx, 0, armY, 30, armY - 6, 11, skin);
      limb(ctx, 0, armY + 6, 30, armY + 12, 11, skin);
      const glowR = 8 + prog * 14;
      const g = ctx.createRadialGradient(40, armY + 2, 2, 40, armY + 2, glowR * 2);
      g.addColorStop(0, def.special.glow);
      g.addColorStop(0.5, def.special.color);
      g.addColorStop(1, 'rgba(255,120,30,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(40, armY + 2, glowR * 2, 0, Math.PI * 2); ctx.fill();
    }
  } else if (f.blocking || f.state === 'blockstun') {
    // Guard up: forearms crossed in front of the face.
    limb(ctx, 0, armY, 26, armY - 18, 12, skin);
    limb(ctx, 0, armY + 4, 24, armY + 16, 12, dark);
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(26, armY - 2, 16, -1.2, 1.2); ctx.stroke();
  } else if (f.state === 'win') {
    // Victor's fist raised.
    limb(ctx, 0, armY, 10, armY - 52, 12, skin);
    limb(ctx, 0, armY, -14, armY + 18, 11, dark);
  } else if (f.state === 'hitstun') {
    // Recoiling, arms flailing back.
    limb(ctx, 0, armY, -22, armY - 14, 11, skin);
    limb(ctx, 0, armY + 4, -18, armY + 20, 11, dark);
  } else if (f.state === 'jump') {
    limb(ctx, 0, armY, 16, armY + 14, 11, skin);
    limb(ctx, 0, armY, -14, armY - 10, 11, dark);
  } else {
    // Idle / walk guard: fists up, ready.
    const sway = Math.sin(time * 3 + f.idleSeed) * 3;
    limb(ctx, 0, armY, 20, armY - 8 + sway, 11, skin);
    limb(ctx, 0, armY + 4, 14, armY + 16, 11, dark);
  }
  ctx.restore();
}

/** A projectile: fireball (orange orb) or storm bolt (cyan zigzag). */
function drawProjectile(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.r * 2.2);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.35, p.glow);
  g.addColorStop(0.7, p.color);
  g.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, p.r * 2.2, 0, Math.PI * 2);
  ctx.fill();
  if (p.kind === 'bolt') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    const dir = Math.sign(p.vx) || 1;
    ctx.moveTo(-18 * dir, -6);
    ctx.lineTo(-4 * dir, 4);
    ctx.lineTo(2 * dir, -8);
    ctx.lineTo(16 * dir, 6);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(0, 0, p.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Health bar, name, round pips and meter for one side. */
function drawFighterHud(ctx, f, side) {
  const barW = 470, barH = 26;
  const x = side === 0 ? 36 : VIEW.width - 36 - barW;
  const y = 26;
  const frac = Math.max(0, f.health / MAX_HEALTH);
  // Back plate.
  ctx.fillStyle = 'rgba(8,4,18,0.75)';
  rr(ctx, x - 4, y - 4, barW + 8, barH + 8, 8);
  ctx.fill();
  // Damage flash (white) under the red/green bar.
  ctx.fillStyle = '#3a0d12';
  rr(ctx, x, y, barW, barH, 5);
  ctx.fill();
  const grad = ctx.createLinearGradient(x, y, x + barW, y);
  if (side === 0) { grad.addColorStop(0, '#ffd166'); grad.addColorStop(1, '#ff5a1e'); }
  else { grad.addColorStop(0, '#22b8e6'); grad.addColorStop(1, '#7fe3ff'); }
  ctx.fillStyle = grad;
  const w = Math.max(0, barW * frac);
  if (side === 0) { rr(ctx, x, y, w, barH, 5); ctx.fill(); }
  else { rr(ctx, x + barW - w, y, w, barH, 5); ctx.fill(); }
  // Name + round pips (pips sit beside the name, never on top of it).
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  const nameW = ctx.measureText(f.def.name).width;
  const nameY = y + barH + 26;
  if (side === 0) {
    ctx.textAlign = 'left';
    ctx.fillText(f.def.name, x, nameY);
    for (let i = 0; i < 2; i += 1) {
      const px = x + nameW + 20 + i * 24;
      ctx.beginPath();
      ctx.arc(px, nameY - 7, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < f.roundsWon ? f.def.accent : 'rgba(255,255,255,0.22)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  } else {
    ctx.textAlign = 'right';
    ctx.fillText(f.def.name, x + barW, nameY);
    for (let i = 0; i < 2; i += 1) {
      const px = x + barW - nameW - 20 - i * 24;
      ctx.beginPath();
      ctx.arc(px, nameY - 7, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < f.roundsWon ? f.def.accent : 'rgba(255,255,255,0.22)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  // Meter bar (bottom corner) — glows gold when a special is ready.
  const meterW = 300, meterH = 12;
  const mx = side === 0 ? 36 : VIEW.width - 36 - meterW;
  const my = VIEW.height - 30;
  ctx.fillStyle = 'rgba(8,4,18,0.75)';
  rr(ctx, mx - 3, my - 3, meterW + 6, meterH + 6, 6);
  ctx.fill();
  ctx.fillStyle = '#241733';
  rr(ctx, mx, my, meterW, meterH, 4);
  ctx.fill();
  const mfrac = f.meter / MAX_METER;
  ctx.fillStyle = mfrac >= 0.5 ? f.def.accent : f.def.color;
  if (mfrac > 0) { rr(ctx, side === 0 ? mx : mx + meterW - meterW * mfrac, my, meterW * mfrac, meterH, 4); ctx.fill(); }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = side === 0 ? 'left' : 'right';
  const label = mfrac >= 0.5 ? 'SPECIAL READY — ' + f.def.special.name.toUpperCase() : 'METER';
  ctx.fillText(label, side === 0 ? mx : mx + meterW, my - 7);
}

/** The round clock, centre top. */
function drawTimer(ctx, seconds) {
  const cx = VIEW.width / 2, cy = 52;
  ctx.fillStyle = 'rgba(8,4,18,0.8)';
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = seconds <= 10 ? '#ff3b30' : '#ffd166';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = seconds <= 10 ? '#ff6b5e' : '#ffffff';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.ceil(seconds)), cx, cy + 1);
  ctx.textBaseline = 'alphabetic';
}

/** Big centre announcement with a scale-in pop. */
function drawAnnounce(ctx, world) {
  if (!world.announce) return;
  const t = Math.min(1, world.phaseTime * 4);
  const scale = 0.7 + 0.3 * (1 - Math.pow(1 - t, 3));
  ctx.save();
  ctx.translate(VIEW.width / 2, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = '900 84px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(10,4,20,0.85)';
  ctx.strokeText(world.announce, 0, 0);
  const grad = ctx.createLinearGradient(0, -60, 0, 20);
  grad.addColorStop(0, '#fff3c4');
  grad.addColorStop(0.5, '#ffd166');
  grad.addColorStop(1, '#ff5a1e');
  ctx.fillStyle = grad;
  ctx.fillText(world.announce, 0, 0);
  if (world.announceSub) {
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.lineWidth = 6;
    ctx.strokeText(world.announceSub, 0, 46);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(world.announceSub, 0, 46);
  }
  ctx.restore();
}

function drawButton(ctx, rect, label, accent) {
  const hover = false;
  ctx.fillStyle = 'rgba(8,4,18,0.8)';
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = '900 28px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  return hover;
}

function drawFighterCard(ctx, def, x, y, w, h, controls) {
  ctx.fillStyle = 'rgba(10,5,22,0.72)';
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 14);
  ctx.stroke();
  // Colour banner + name.
  ctx.fillStyle = def.color;
  rr(ctx, x, y, w, 52, 14);
  ctx.fill();
  ctx.fillRect(x, y + 38, w, 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(def.name, x + w / 2, y + 37);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(def.title, x + w / 2, y + 84);
  ctx.fillStyle = '#d9cde8';
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  wrapText(ctx, def.blurb, x + w / 2, y + 112, w - 36, 21);
  ctx.fillStyle = def.accent;
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('SPECIAL: ' + def.special.name.toUpperCase(), x + w / 2, y + h - 52);
  ctx.fillStyle = '#cdbfe0';
  ctx.font = '13.5px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(controls, x + w / 2, y + h - 28);
}

function wrapText(ctx, text, cx, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, yy);
      line = word;
      yy += lineH;
    } else line = test;
  }
  ctx.fillText(line, cx, yy);
}

/** Title / character-select screen. */
function drawTitle(ctx, world, time, muted) {
  ctx.fillStyle = 'rgba(8,4,18,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = '900 96px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(10,4,20,0.9)';
  ctx.strokeText('EMBER CLASH', VIEW.width / 2, 128);
  const grad = ctx.createLinearGradient(0, 60, 0, 140);
  grad.addColorStop(0, '#fff3c4');
  grad.addColorStop(0.45, '#ffb347');
  grad.addColorStop(1, '#ff5a1e');
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', VIEW.width / 2, 128);
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('TWO-PLAYER FIGHTING  ·  BEST OF 3  ·  FIRST TO 2 ROUNDS', VIEW.width / 2, 168);
  ctx.fillStyle = '#cdbfe0';
  ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Hold BACK to block · Meter builds as you fight · 50 meter buys a special', VIEW.width / 2, 196);

  drawFighterCard(ctx, FIGHTERS.ember, 150, 222, 430, 300, 'A/D move · W jump · S crouch · F jab · G kick · H fireball');
  drawFighterCard(ctx, FIGHTERS.tempest, 700, 222, 430, 300, '←/→ move · ↑ jump · ↓ crouch · K jab · L kick · ; lightning');
  ctx.font = '900 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('VS', VIEW.width / 2, 380);

  drawButton(ctx, TITLE_FIGHT_BUTTON, 'FIGHT!', '#ffd166');
  ctx.fillStyle = '#cdbfe0';
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('or press ENTER  ·  M mutes sound  ·  click the fighters to watch them idle', VIEW.width / 2, 660);

  // Mute toggle, top right.
  ctx.fillStyle = 'rgba(8,4,18,0.8)';
  rr(ctx, TITLE_MUTE_BUTTON.x, TITLE_MUTE_BUTTON.y, TITLE_MUTE_BUTTON.w, TITLE_MUTE_BUTTON.h, 8);
  ctx.fill();
  ctx.strokeStyle = '#cdbfe0';
  ctx.lineWidth = 1.5;
  rr(ctx, TITLE_MUTE_BUTTON.x, TITLE_MUTE_BUTTON.y, TITLE_MUTE_BUTTON.w, TITLE_MUTE_BUTTON.h, 8);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(muted ? 'MUTED' : 'SOUND ON', TITLE_MUTE_BUTTON.x + TITLE_MUTE_BUTTON.w / 2, TITLE_MUTE_BUTTON.y + 22);
}

/** Match-end screen: winner, final score, rematch. */
function drawEnd(ctx, world) {
  ctx.fillStyle = 'rgba(8,4,18,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = world.winner;
  ctx.textAlign = 'center';
  ctx.font = '900 76px "Trebuchet MS", Verdana, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(10,4,20,0.9)';
  ctx.strokeText(`${w.def.name} WINS!`, VIEW.width / 2, 260);
  const grad = ctx.createLinearGradient(0, 200, 0, 280);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, w.def.color);
  ctx.fillStyle = grad;
  ctx.fillText(`${w.def.name} WINS!`, VIEW.width / 2, 260);
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${w.def.fullName} — ${w.def.title}`, VIEW.width / 2, 312);
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = w.def.accent;
  ctx.fillText(`ROUNDS  ${world.p1.roundsWon} — ${world.p2.roundsWon}`, VIEW.width / 2, 372);
  ctx.fillStyle = '#cdbfe0';
  ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('The roof is theirs. Run it back?', VIEW.width / 2, 420);
  drawButton(ctx, END_REMATCH_BUTTON, 'REMATCH', w.def.accent);
  ctx.fillStyle = '#cdbfe0';
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('or press R', VIEW.width / 2, 660);
}

/** The whole frame: stage, fighters, projectiles, particles, HUD, screens. */
export function drawWorld(ctx, world, time, muted) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  const off = world.particles.offset();
  ctx.save();
  ctx.translate(off.x, off.y);
  drawStage(ctx, time);
  for (const p of world.projectiles) drawProjectile(ctx, p, time);
  drawFighter(ctx, world.p1, time);
  drawFighter(ctx, world.p2, time);
  world.particles.draw(ctx);
  ctx.restore();

  // KO flash.
  if (world.particles.flash > 0) {
    ctx.fillStyle = `rgba(255,240,200,${world.particles.flash * 0.5})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  if (world.phase === 'title') {
    drawTitle(ctx, world, time, muted);
    return;
  }
  drawFighterHud(ctx, world.p1, 0);
  drawFighterHud(ctx, world.p2, 1);
  drawTimer(ctx, world.timeLeft);
  ctx.fillStyle = '#cdbfe0';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(STAGE.name + `  ·  ROUND ${world.round}`, VIEW.width / 2, 116);
  drawAnnounce(ctx, world);
  if (world.phase === 'matchEnd') drawEnd(ctx, world);
}
