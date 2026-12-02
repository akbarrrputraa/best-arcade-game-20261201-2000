// Screenshot scenes: deterministic staged states of the real game, driven
// by ?shot=<name>&seed=<n> in the URL. Each one sets up the world exactly
// (score, hulls, wave, enemies, bullets, embers) and then simulates a few
// fixed steps, so the screenshot is a real render of the game's own code —
// never a mock, never an edited image.
//
//   ?shot=title  — title screen
//   ?shot=play   — wave 3 mid-fight, combo climbing
//   ?shot=hot    — wave 6, one hull left, boss + swarm, big combo
//   ?shot=end    — game over with a final score
import { CONFIG } from './config.js';
import { spawnEnemy, dropEmbers } from './entities.js';
import { startWave, edgeSpawn } from './waves.js';

function place(world, kind, x, y) {
  const e = spawnEnemy(world, kind, x, y);
  e.vx = (world.rng() - 0.5) * 120;
  e.vy = (world.rng() - 0.5) * 120;
  return e;
}

export function applyShot(world, name) {
  const p = world.player;
  if (name === 'title') {
    world.state = 'title';
    world.best = 12450;
    return;
  }

  world.state = 'playing';
  world.best = 12450;

  if (name === 'play') {
    world.score = 4830;
    world.wave = 3;
    world.combo = 12;
    world.comboMult = 3;
    world.comboTimer = 3.2;
    p.x = 560; p.y = 520; p.angle = -0.7;
    p.hulls = 3;
    world.spawnQueue = [];
    place(world, 'mote', 420, 240);
    place(world, 'mote', 700, 210);
    place(world, 'mote', 880, 300);
    place(world, 'stinger', 980, 180);
    place(world, 'stinger', 300, 330);
    place(world, 'splitter', 780, 420);
    place(world, 'mote', 1020, 480);
    place(world, 'shard', 640, 300);
    dropEmbers(world, 700, 420, 3);
    dropEmbers(world, 480, 380, 2);
    world.bullets.push(
      { x: 620, y: 480, vx: 500, vy: -520, friendly: true, damage: 1, radius: 4, life: 1 },
      { x: 660, y: 470, vx: 620, vy: -380, friendly: true, damage: 1, radius: 4, life: 1 },
      { x: 950, y: 210, vx: -160, vy: 140, friendly: false, damage: 1, radius: 6, life: 3 },
    );
    world.pickups.push({ kind: 'spread', x: 420, y: 600, radius: 14, life: 8, phase: 0.5 });
    world.waveBanner = 0;
    return;
  }

  if (name === 'hot') {
    world.score = 12840;
    world.wave = 6;
    world.combo = 31;
    world.comboMult = 7;
    world.comboTimer = 3.8;
    p.x = 640; p.y = 560; p.angle = -1.2;
    p.hulls = 1;
    p.spreadTimer = 6.5;
    world.spawnQueue = [];
    place(world, 'stormhead', 640, 230);
    place(world, 'mote', 380, 260);
    place(world, 'mote', 900, 260);
    place(world, 'mote', 520, 180);
    place(world, 'mote', 780, 180);
    place(world, 'stinger', 240, 380);
    place(world, 'stinger', 1040, 380);
    place(world, 'splitter', 440, 460);
    place(world, 'splitter', 840, 460);
    place(world, 'shard', 600, 330);
    place(world, 'shard', 690, 340);
    place(world, 'shard', 730, 300);
    dropEmbers(world, 700, 480, 4);
    dropEmbers(world, 560, 430, 3);
    world.bullets.push(
      { x: 600, y: 500, vx: 300, vy: -640, friendly: true, damage: 1, radius: 4, life: 1 },
      { x: 640, y: 500, vx: 80, vy: -700, friendly: true, damage: 1, radius: 4, life: 1 },
      { x: 680, y: 500, vx: -260, vy: -660, friendly: true, damage: 1, radius: 4, life: 1 },
      { x: 640, y: 300, vx: 0, vy: 150, friendly: false, damage: 1, radius: 6, life: 4 },
      { x: 600, y: 290, vx: -90, vy: 120, friendly: false, damage: 1, radius: 6, life: 4 },
      { x: 680, y: 290, vx: 90, vy: 120, friendly: false, damage: 1, radius: 6, life: 4 },
    );
    world.waveBannerText = 'WAVE 6 — STORMHEAD';
    world.waveBanner = 1.4;
    return;
  }

  if (name === 'end') {
    world.score = 12450;
    world.wave = 7;
    world.best = 12450;
    p.hulls = 0;
    p.alive = false;
    p.x = 640; p.y = 520;
    world.spawnQueue = [];
    place(world, 'mote', 420, 260);
    place(world, 'mote', 880, 300);
    place(world, 'stinger', 980, 200);
    place(world, 'splitter', 700, 200);
    world.state = 'gameover';
    return;
  }

  // Unknown shot name: plain title.
  world.state = 'title';
}

export const SHOT_NAMES = ['title', 'play', 'hot', 'end'];
