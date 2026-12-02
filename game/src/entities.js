// Entities: the player skiff, the Hollow drones, bullets, ember shards,
// pickups and particles. One update function per kind; the world owns the
// arrays and the score, this file owns how each thing moves and collides.
import { CONFIG } from './config.js';

const TAU = Math.PI * 2;

export function createPlayer() {
  const p = CONFIG.player;
  return {
    x: 640, y: 560, vx: 0, vy: 0, angle: -Math.PI / 2,
    radius: p.radius, hulls: p.maxHulls, fireTimer: 0,
    dashTimer: 0, dashCooldown: 0, dashX: 0, dashY: 1,
    invuln: 0, alive: true,
    shield: false, spreadTimer: 0, rapidTimer: 0,
  };
}

export function spawnEnemy(world, kind, x, y) {
  const def = CONFIG.enemies[kind];
  const e = {
    kind, x, y, vx: 0, vy: 0,
    hp: def.hp, maxHp: def.hp, radius: def.radius,
    speed: def.speed * (1 + (world.wave - 1) * 0.045),
    score: def.score, embers: def.embers, color: def.color,
    angle: 0, shootTimer: 1 + world.rng() * 1.5,
    wobble: world.rng() * TAU, flash: 0, born: world.time,
  };
  world.enemies.push(e);
  return e;
}

export function firePlayerBullet(world) {
  const p = world.player;
  const shots = p.spreadTimer > 0 ? [-0.16, 0, 0.16] : [0];
  for (const off of shots) {
    const a = p.angle + off;
    world.bullets.push({
      x: p.x + Math.cos(a) * (p.radius + 6),
      y: p.y + Math.sin(a) * (p.radius + 6),
      vx: Math.cos(a) * CONFIG.player.bulletSpeed,
      vy: Math.sin(a) * CONFIG.player.bulletSpeed,
      friendly: true, damage: CONFIG.player.bulletDamage,
      radius: 4, life: 1.1,
    });
  }
}

export function dropEmbers(world, x, y, count) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * TAU;
    const s = 60 + world.rng() * 140;
    world.embers.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      radius: 7, life: CONFIG.embers.life, value: CONFIG.embers.value,
      phase: world.rng() * TAU,
    });
  }
}

export function dropPickup(world, x, y) {
  const kinds = ['shield', 'spread', 'rapid'];
  world.pickups.push({
    kind: kinds[Math.floor(world.rng() * kinds.length)],
    x, y, radius: 14, life: CONFIG.pickups.life, phase: world.rng() * TAU,
  });
}

export function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    if (world.particles.length >= CONFIG.particles.max) return;
    const a = world.rng() * TAU;
    const s = (0.3 + world.rng() * 0.7) * speed;
    world.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      radius: 1.5 + world.rng() * 3.5, life: 0.35 + world.rng() * 0.45,
      maxLife: 0.8, color,
    });
  }
}

export function damageEnemy(world, e, dmg) {
  e.hp -= dmg;
  e.flash = 0.09;
  if (e.hp > 0) return false;
  // Death: score pays the combo multiplier, embers spill, maybe a pickup.
  const mult = world.comboMult;
  world.addScore(e.score * mult, e.x, e.y);
  dropEmbers(world, e.x, e.y, e.embers);
  burst(world, e.x, e.y, e.color, e.kind === 'stormhead' ? 46 : 16, 260);
  world.audio.explode();
  world.shake(Math.min(10, 3 + e.radius * 0.2));
  if (e.kind === 'splitter') {
    for (let i = 0; i < 3; i++) {
      const s = spawnEnemy(world, 'shard', e.x + (world.rng() - 0.5) * 30, e.y + (world.rng() - 0.5) * 30);
      const a = world.rng() * TAU;
      s.vx = Math.cos(a) * 160; s.vy = Math.sin(a) * 160;
    }
  }
  if (world.rng() < CONFIG.pickups.dropChance) dropPickup(world, e.x, e.y);
  return true;
}

// --- per-frame updates -------------------------------------------------

export function updatePlayer(world, dt, input) {
  const p = world.player;
  const c = CONFIG.player;
  if (!p.alive) return;

  const ax = input.axis();
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.vx = p.dashX * c.dashSpeed;
    p.vy = p.dashY * c.dashSpeed;
  } else {
    p.vx += ax.x * c.accel * dt;
    p.vy += ax.y * c.accel * dt;
    const drag = Math.exp(-c.drag * dt);
    p.vx *= drag; p.vy *= drag;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > c.maxSpeed) { p.vx = (p.vx / sp) * c.maxSpeed; p.vy = (p.vy / sp) * c.maxSpeed; }
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  const a = CONFIG.arena;
  p.x = Math.max(a.x + p.radius, Math.min(a.x + a.w - p.radius, p.x));
  p.y = Math.max(a.y + p.radius, Math.min(a.y + a.h - p.radius, p.y));

  p.angle = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);

  // Dash: Shift / right-click, or Space when standing still is fire only.
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  if ((input.wasPressed('shift') || input.wasPressed('dash')) && p.dashCooldown <= 0 && p.dashTimer <= 0) {
    const mx = input.mouse.x - p.x, my = input.mouse.y - p.y;
    const len = Math.hypot(mx, my) || 1;
    p.dashX = mx / len; p.dashY = my / len;
    // Dash toward movement when the mouse sits on the ship.
    if (len < 24 && (ax.x || ax.y)) { p.dashX = ax.x; p.dashY = ax.y; }
    p.dashTimer = c.dashTime;
    p.dashCooldown = c.dashCooldown;
    p.invuln = Math.max(p.invuln, c.dashTime + 0.08);
    world.audio.dash();
    burst(world, p.x, p.y, '#7df9ff', 10, 180);
  }

  p.invuln = Math.max(0, p.invuln - dt);
  p.spreadTimer = Math.max(0, p.spreadTimer - dt);
  p.rapidTimer = Math.max(0, p.rapidTimer - dt);

  p.fireTimer -= dt;
  const interval = p.rapidTimer > 0 ? c.fireInterval * 0.55 : c.fireInterval;
  if (input.firing() && p.fireTimer <= 0) {
    firePlayerBullet(world);
    p.fireTimer = interval;
    world.audio.shoot();
  }

  // Dashing through a drone shreds it: the risk move that pays.
  if (p.dashTimer > 0) {
    for (const e of world.enemies) {
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < e.radius + p.radius + 6) damageEnemy(world, e, CONFIG.player.dashDamage);
    }
  }
}

export function updateEnemies(world, dt) {
  const p = world.player;
  for (const e of world.enemies) {
    e.flash = Math.max(0, e.flash - dt);
    const dx = p.x - e.x, dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    e.angle = Math.atan2(dy, dx);
    if (e.kind === 'mote' || e.kind === 'shard') {
      const wob = Math.sin(world.time * 3 + e.wobble) * 0.35;
      const a = e.angle + wob;
      e.vx += (Math.cos(a) * e.speed - e.vx) * Math.min(1, 3 * dt);
      e.vy += (Math.sin(a) * e.speed - e.vy) * Math.min(1, 3 * dt);
    } else if (e.kind === 'stinger') {
      // Keeps a firing distance: closes in far away, backs off up close.
      const want = 260;
      const dir = d > want + 30 ? 1 : d < want - 30 ? -1 : 0;
      const strafe = Math.sin(world.time * 1.4 + e.wobble) * 0.6;
      const ax = Math.cos(e.angle) * dir + Math.cos(e.angle + Math.PI / 2) * strafe;
      const ay = Math.sin(e.angle) * dir + Math.sin(e.angle + Math.PI / 2) * strafe;
      const al = Math.hypot(ax, ay) || 1;
      e.vx += ((ax / al) * e.speed - e.vx) * Math.min(1, 2.5 * dt);
      e.vy += ((ay / al) * e.speed - e.vy) * Math.min(1, 2.5 * dt);
      e.shootTimer -= dt;
      if (e.shootTimer <= 0 && d < 560 && p.alive) {
        e.shootTimer = CONFIG.stingerShotInterval * (0.85 + world.rng() * 0.3);
        world.bullets.push({
          x: e.x + Math.cos(e.angle) * (e.radius + 4),
          y: e.y + Math.sin(e.angle) * (e.radius + 4),
          vx: Math.cos(e.angle) * CONFIG.stingerShotSpeed,
          vy: Math.sin(e.angle) * CONFIG.stingerShotSpeed,
          friendly: false, damage: 1, radius: CONFIG.enemyBulletRadius, life: 4,
        });
        world.audio.shoot();
      }
    } else if (e.kind === 'splitter' || e.kind === 'stormhead') {
      e.vx += (Math.cos(e.angle) * e.speed - e.vx) * Math.min(1, 2 * dt);
      e.vy += (Math.sin(e.angle) * e.speed - e.vy) * Math.min(1, 2 * dt);
      if (e.kind === 'stormhead') {
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && p.alive) {
          e.shootTimer = 2.1;
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * TAU + world.time;
            world.bullets.push({
              x: e.x + Math.cos(a) * (e.radius + 4),
              y: e.y + Math.sin(a) * (e.radius + 4),
              vx: Math.cos(a) * 150, vy: Math.sin(a) * 150,
              friendly: false, damage: 1, radius: CONFIG.enemyBulletRadius, life: 5,
            });
          }
          world.audio.boss();
        }
      }
    }
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    const ar = CONFIG.arena;
    e.x = Math.max(ar.x + e.radius, Math.min(ar.x + ar.w - e.radius, e.x));
    e.y = Math.max(ar.y + e.radius, Math.min(ar.y + ar.h - e.radius, e.y));
  }
}

export function updateBullets(world, dt) {
  const a = CONFIG.arena;
  for (const b of world.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.x < a.x - 20 || b.x > a.x + a.w + 20 || b.y < a.y - 20 || b.y > a.y + a.h + 20) b.life = 0;
  }
  world.bullets = world.bullets.filter((b) => b.life > 0);
}

export function updateEmbers(world, dt) {
  const p = world.player;
  for (const m of world.embers) {
    m.life -= dt;
    m.phase += dt * 5;
    const dx = p.x - m.x, dy = p.y - m.y;
    const d = Math.hypot(dx, dy);
    if (p.alive && d < CONFIG.embers.magnetRadius) {
      const pull = 620 * (1 - d / CONFIG.embers.magnetRadius) + 160;
      m.vx += (dx / (d || 1)) * pull * dt * 4;
      m.vy += (dy / (d || 1)) * pull * dt * 4;
    } else {
      const drag = Math.exp(-2.2 * dt);
      m.vx *= drag; m.vy *= drag;
    }
    m.x += m.vx * dt;
    m.y += m.vy * dt;
  }
  world.embers = world.embers.filter((m) => m.life > 0);
}

export function updatePickups(world, dt) {
  for (const u of world.pickups) {
    u.life -= dt;
    u.phase += dt * 3;
  }
  world.pickups = world.pickups.filter((u) => u.life > 0);
}

export function updateParticles(world, dt) {
  for (const pt of world.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    const drag = Math.exp(-2.5 * dt);
    pt.vx *= drag; pt.vy *= drag;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
}

export function hurtPlayer(world) {
  const p = world.player;
  if (!p.alive || p.invuln > 0) return;
  if (p.shield) {
    p.shield = false;
    p.invuln = CONFIG.player.invulnTime;
    world.audio.hit();
    world.shake(CONFIG.shake.hit);
    burst(world, p.x, p.y, '#7df9ff', 18, 240);
    world.floaters.push({ x: p.x, y: p.y - 30, text: 'SHIELD DOWN', color: '#7df9ff', life: 1.1 });
    return;
  }
  p.hulls -= 1;
  p.invuln = CONFIG.player.invulnTime;
  world.combo = 0;
  world.comboMult = 1;
  world.audio.hit();
  world.shake(CONFIG.shake.death);
  burst(world, p.x, p.y, '#ff5d73', 30, 320);
  if (p.hulls <= 0) {
    p.alive = false;
    burst(world, p.x, p.y, '#ffd166', 60, 420);
    world.audio.gameOver();
  }
}

// Collisions: bullets vs enemies, bullets vs player, enemies vs player,
// embers and pickups vs player.
export function collide(world) {
  const p = world.player;
  for (const b of world.bullets) {
    if (b.life <= 0) continue;
    if (b.friendly) {
      for (const e of world.enemies) {
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - b.x, e.y - b.y) < e.radius + b.radius) {
          b.life = 0;
          burst(world, b.x, b.y, '#ffe066', 4, 140);
          damageEnemy(world, e, b.damage);
          break;
        }
      }
    } else if (p.alive) {
      if (Math.hypot(p.x - b.x, p.y - b.y) < p.radius + b.radius - 2) {
        b.life = 0;
        hurtPlayer(world);
      }
    }
  }
  world.bullets = world.bullets.filter((b) => b.life > 0);

  if (p.alive) {
    for (const e of world.enemies) {
      if (e.hp <= 0) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) < e.radius + p.radius - 3) {
        if (p.dashTimer <= 0) hurtPlayer(world);
        else damageEnemy(world, e, CONFIG.player.dashDamage);
      }
    }
    for (const m of world.embers) {
      if (m.life <= 0) continue;
      if (Math.hypot(m.x - p.x, m.y - p.y) < CONFIG.embers.collectRadius) {
        m.life = 0;
        const near = world.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < CONFIG.combo.braveRadius);
        const gain = Math.round(m.value * world.comboMult * (near ? 1 + CONFIG.combo.braveBonus : 1));
        world.addScore(gain, m.x, m.y, near ? 'BRAVE +' + gain : '+' + gain);
        world.combo += 1;
        world.comboTimer = CONFIG.combo.decayDelay;
        world.comboMult = Math.min(CONFIG.combo.max, 1 + Math.floor(world.combo / 5));
        world.audio.ember();
      }
    }
    for (const u of world.pickups) {
      if (u.life <= 0) continue;
      if (Math.hypot(u.x - p.x, u.y - p.y) < p.radius + u.radius) {
        u.life = 0;
        if (u.kind === 'shield') p.shield = true;
        if (u.kind === 'spread') p.spreadTimer = CONFIG.pickups.spreadTime;
        if (u.kind === 'rapid') p.rapidTimer = CONFIG.pickups.rapidTime;
        world.audio.pickup();
        world.floaters.push({ x: p.x, y: p.y - 34, text: u.kind.toUpperCase() + '!', color: '#7df9ff', life: 1.2 });
        burst(world, p.x, p.y, '#7df9ff', 14, 200);
      }
    }
  }
  world.enemies = world.enemies.filter((e) => e.hp > 0);
  world.embers = world.embers.filter((m) => m.life > 0);
  world.pickups = world.pickups.filter((u) => u.life > 0);
}
