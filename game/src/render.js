// Rendering: everything the player sees, drawn on one canvas. The HUD is
// part of the canvas (never DOM) so a screenshot always shows the score at
// the top, hulls in the top-left corner and the wave in the top-right.
import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawShip(ctx, x, y, angle, radius, color, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = glow;
  ctx.shadowBlur = 16;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(radius + 6, 0);
  ctx.lineTo(-radius * 0.8, radius * 0.75);
  ctx.lineTo(-radius * 0.4, 0);
  ctx.lineTo(-radius * 0.8, -radius * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(radius * 0.25, 0, radius * 0.28, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.shadowColor = e.color;
  ctx.shadowBlur = e.kind === 'stormhead' ? 26 : 14;
  const flash = e.flash > 0;
  ctx.fillStyle = flash ? '#ffffff' : e.color;
  ctx.strokeStyle = flash ? '#ffffff' : e.color;
  if (e.kind === 'mote') {
    ctx.rotate(e.angle);
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      const r = i % 2 === 0 ? e.radius : e.radius * 0.45;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
  } else if (e.kind === 'stinger') {
    ctx.rotate(e.angle);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#1b1030';
    ctx.beginPath();
    ctx.moveTo(e.radius, 0); ctx.lineTo(e.radius + 12, 0);
    ctx.moveTo(-e.radius * 0.5, e.radius * 0.7); ctx.lineTo(-e.radius * 0.5 - 8, e.radius * 0.7 + 8);
    ctx.moveTo(-e.radius * 0.5, -e.radius * 0.7); ctx.lineTo(-e.radius * 0.5 - 8, -e.radius * 0.7 - 8);
    ctx.stroke();
    ctx.fillStyle = '#1b1030';
    ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.35, 0, TAU); ctx.fill();
  } else if (e.kind === 'splitter' || e.kind === 'stormhead') {
    ctx.rotate(e.angle + Math.sin(e.wobble) * 0.2);
    const r = e.radius;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(10,6,24,0.85)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, TAU); ctx.fill();
    ctx.fillStyle = flash ? '#ffffff' : '#ffe066';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, TAU); ctx.fill();
    if (e.kind === 'stormhead') {
      ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r + 10 + Math.sin(e.wobble * 2) * 3, 0, TAU); ctx.stroke();
    }
  } else { // shard
    ctx.rotate(e.angle);
    ctx.beginPath();
    ctx.moveTo(e.radius, 0);
    ctx.lineTo(-e.radius, e.radius * 0.8);
    ctx.lineTo(-e.radius, -e.radius * 0.8);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // Health bar over anything tougher than one hit.
  if (e.maxHp > 1 && e.hp < e.maxHp) {
    const w = e.radius * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 12, w, 5);
    ctx.fillStyle = '#7dff9e';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 12, w * (e.hp / e.maxHp), 5);
  }
}

function drawBackground(ctx, world) {
  const W = CONFIG.width, H = CONFIG.height;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d0a24');
  g.addColorStop(0.55, '#0a0918');
  g.addColorStop(1, '#120a20');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Starfield: two parallax layers, fixed per seed so shots are stable.
  for (const s of world.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(world.time * s.tw + s.ph));
    ctx.globalAlpha = tw * s.a;
    ctx.fillStyle = s.c;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Arena fence.
  const a = CONFIG.arena;
  ctx.strokeStyle = 'rgba(125, 249, 255, 0.22)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(a.x, a.y, a.w, a.h);
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(125, 249, 255, 0.05)';
  ctx.fillRect(a.x, a.y, a.w, a.h);
}

function drawHud(ctx, world) {
  const p = world.player;
  // Score, top center.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '700 44px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = 'rgba(255, 209, 102, 0.6)';
  ctx.shadowBlur = 14;
  ctx.fillText(String(world.score).padStart(6, '0'), 640, 56);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('S C O R E', 640, 76);

  // Hulls (lives), top-left corner.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('H U L L S', 40, 30);
  for (let i = 0; i < CONFIG.player.maxHulls; i++) {
    const x = 52 + i * 34, y = 52;
    if (i < p.hulls) drawShip(ctx, x, y, -Math.PI / 2, 11, '#7df9ff', '#7df9ff');
    else {
      ctx.save();
      ctx.translate(x, y); ctx.rotate(-Math.PI / 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(15, 0); ctx.lineTo(-9, 8); ctx.lineTo(-5, 0); ctx.lineTo(-9, -8);
      ctx.closePath(); ctx.stroke();
      ctx.restore();
    }
  }
  if (p.shield) {
    ctx.fillStyle = '#7df9ff';
    ctx.font = '700 13px "Segoe UI", Arial, sans-serif';
    ctx.fillText('◈ SHIELD', 40, 84);
  }

  // Wave, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('W A V E', 1240, 30);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 40px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(world.wave), 1240, 64);

  // Combo bar under the score.
  if (world.comboMult > 1 || world.combo > 0) {
    const w = 180;
    const frac = world.comboTimer / CONFIG.combo.decayDelay;
    ctx.textAlign = 'center';
    ctx.fillStyle = world.comboMult >= 4 ? '#ff9e5d' : '#ffe066';
    ctx.font = '800 20px "Segoe UI", Arial, sans-serif';
    ctx.fillText('COMBO ×' + world.comboMult, 640, 108);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(640 - w / 2, 114, w, 5);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(640 - w / 2, 114, w * Math.max(0, frac), 5);
  }

  // Active power-up timers, bottom-left inside the arena.
  ctx.textAlign = 'left';
  let ty = 716;
  ctx.font = '700 14px "Segoe UI", Arial, sans-serif';
  if (p.spreadTimer > 0) { ctx.fillStyle = '#c77dff'; ctx.fillText('SPREAD ' + Math.ceil(p.spreadTimer) + 's', 48, ty); ty -= 20; }
  if (p.rapidTimer > 0) { ctx.fillStyle = '#7dff9e'; ctx.fillText('RAPID ' + Math.ceil(p.rapidTimer) + 's', 48, ty); ty -= 20; }
  if (p.dashCooldown > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillText('DASH …', 48, ty);
  } else {
    ctx.fillStyle = '#7df9ff';
    ctx.fillText('DASH READY', 48, ty);
  }

  // Best score, bottom-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.font = '600 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText('BEST  ' + String(world.best).padStart(6, '0'), 1232, 724);
}

function drawFloaters(ctx, world) {
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.font = '800 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8, 6, 20, 0.82)';
  rr(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 249, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(5, 4, 14, 0.55)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  // A few drifting embers behind the title.
  for (const s of world.titleEmbers) {
    ctx.globalAlpha = 0.5 + 0.5 * Math.sin(world.time * 1.5 + s.ph);
    ctx.fillStyle = '#ffb020';
    ctx.beginPath();
    ctx.arc(s.x, (s.y - world.time * 12) % 800, s.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  panel(ctx, 340, 150, 600, 500);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb020';
  ctx.font = '800 15px "Segoe UI", Arial, sans-serif';
  ctx.fillText('S A L V A G E   O F   T H E   L A S T   L I G H T', 640, 196);
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 84px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = 'rgba(255, 176, 32, 0.7)';
  ctx.shadowBlur = 26;
  ctx.fillText('EMBERFALL', 640, 286);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.font = '400 19px "Segoe UI", Arial, sans-serif';
  ctx.fillText('The Hollow have swallowed the harbor lights.', 640, 330);
  ctx.fillText('Pilot the skiff Kite. Burn the drones. Gather the embers.', 640, 358);

  ctx.fillStyle = '#7df9ff';
  ctx.font = '700 17px "Segoe UI", Arial, sans-serif';
  ctx.fillText('WASD / ARROWS — fly      MOUSE — aim      HOLD CLICK — fire', 640, 420);
  ctx.fillText('SHIFT / RIGHT-CLICK — dash through drones      R — restart', 640, 448);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '400 16px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Embers raise your combo — grab them close to danger for BRAVE bonus.', 640, 486);
  ctx.fillText('Clear waves to climb. Three hulls. No second chances.', 640, 512);

  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd166';
  ctx.font = '800 24px "Segoe UI", Arial, sans-serif';
  ctx.fillText('— CLICK TO LAUNCH —', 640, 580);
  ctx.globalAlpha = 1;

  if (world.best > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = '600 15px "Segoe UI", Arial, sans-serif';
    ctx.fillText('BEST  ' + String(world.best).padStart(6, '0'), 640, 622);
  }
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(10, 2, 8, 0.62)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  panel(ctx, 380, 170, 520, 460);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d73';
  ctx.font = '900 58px "Segoe UI", Arial, sans-serif';
  ctx.shadowColor = 'rgba(255, 93, 115, 0.6)';
  ctx.shadowBlur = 20;
  ctx.fillText('GAME OVER', 640, 258);
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '400 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('The Kite went dark over the harbor.', 640, 296);

  ctx.fillStyle = '#ffd166';
  ctx.font = '700 15px "Segoe UI", Arial, sans-serif';
  ctx.fillText('F I N A L   S C O R E', 640, 352);
  ctx.font = '900 72px "Segoe UI", Arial, sans-serif';
  ctx.fillText(String(world.score).padStart(6, '0'), 640, 432);

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 19px "Segoe UI", Arial, sans-serif';
  ctx.fillText('WAVE REACHED  ' + world.wave + '      •      BEST  ' + String(world.best).padStart(6, '0'), 640, 480);
  if (world.score >= world.best && world.score > 0) {
    ctx.fillStyle = '#7dff9e';
    ctx.font = '800 18px "Segoe UI", Arial, sans-serif';
    ctx.fillText('★ NEW BEST ★', 640, 516);
  }
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#7df9ff';
  ctx.font = '800 22px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', 640, 578);
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5, 4, 14, 0.6)';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 54px "Segoe UI", Arial, sans-serif';
  ctx.fillText('PAUSED', 640, 400);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = '400 18px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Press P to resume', 640, 440);
}

export function render(ctx, world) {
  ctx.save();
  if (world.shakeMag > 0.3) {
    ctx.translate((Math.random() - 0.5) * world.shakeMag, (Math.random() - 0.5) * world.shakeMag);
  }
  drawBackground(ctx, world);

  // Embers (score shards).
  for (const m of world.embers) {
    const blink = m.life < 1.5 ? (Math.sin(m.phase * 6) > 0 ? 1 : 0.25) : 1;
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#ffb020';
    ctx.shadowColor = '#ffb020';
    ctx.shadowBlur = 12;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(m.phase * 0.4);
    ctx.beginPath();
    ctx.moveTo(0, -m.radius);
    ctx.lineTo(m.radius * 0.7, 0);
    ctx.lineTo(0, m.radius);
    ctx.lineTo(-m.radius * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;

  // Pickups.
  for (const u of world.pickups) {
    const bob = Math.sin(u.phase) * 3;
    ctx.save();
    ctx.translate(u.x, u.y + bob);
    ctx.shadowBlur = 14;
    const color = u.kind === 'shield' ? '#7df9ff' : u.kind === 'spread' ? '#c77dff' : '#7dff9e';
    ctx.shadowColor = color;
    ctx.fillStyle = 'rgba(8, 6, 20, 0.9)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, u.radius, 0, TAU);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = '900 16px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(u.kind === 'shield' ? '◈' : u.kind === 'spread' ? '✦' : '»', 0, 1);
    ctx.textBaseline = 'alphabetic';
    ctx.restore();
  }

  // Enemies, then bullets, then the player.
  for (const e of world.enemies) drawEnemy(ctx, e);

  for (const b of world.bullets) {
    ctx.fillStyle = b.friendly ? '#ffe066' : '#ff5d73';
    ctx.shadowColor = b.friendly ? '#ffe066' : '#ff5d73';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, TAU);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  // Particles.
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.radius, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const p = world.player;
  if (p.alive && world.state !== 'title') {
    // Dash cooldown ring under the ship.
    if (p.dashCooldown > 0) {
      ctx.strokeStyle = 'rgba(125, 249, 255, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 10, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - p.dashCooldown / CONFIG.player.dashCooldown));
      ctx.stroke();
    }
    const blink = p.invuln > 0 && Math.sin(world.time * 24) > 0;
    ctx.globalAlpha = blink ? 0.35 : 1;
    drawShip(ctx, p.x, p.y, p.angle, p.radius, p.shield ? '#7df9ff' : '#e8f6ff', '#7df9ff');
    if (p.shield) {
      ctx.strokeStyle = 'rgba(125, 249, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 9, 0, TAU);
      ctx.stroke();
    }
    // Aim tick.
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(p.angle) * 34, p.y + Math.sin(p.angle) * 34, 5, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Wave banner.
  if (world.waveBanner > 0 && world.state === 'playing') {
    ctx.globalAlpha = Math.min(1, world.waveBanner);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 46px "Segoe UI", Arial, sans-serif';
    ctx.shadowColor = 'rgba(125, 249, 255, 0.8)';
    ctx.shadowBlur = 18;
    ctx.fillText(world.waveBannerText, 640, 330);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  drawFloaters(ctx, world);
  drawHud(ctx, world);

  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'gameover') drawGameOver(ctx, world);
  if (world.state === 'paused') drawPaused(ctx);

  ctx.restore();
}
