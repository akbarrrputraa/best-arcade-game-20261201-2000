// Waves: what spawns, when, and the clear bonus. A wave is a queue of
// kinds dealt out at the arena's edges; the wave ends when the queue is
// empty and no enemy is left. Every 5th wave a Stormhead boss leads.
import { CONFIG } from './config.js';
import { spawnEnemy } from './entities.js';

export function waveComposition(wave) {
  const w = CONFIG.waves;
  const list = [];
  const motes = w.moteBase + (wave - 1) * w.motePerWave;
  for (let i = 0; i < motes; i++) list.push('mote');
  if (wave >= w.stingerFrom) {
    const n = (wave - w.stingerFrom + 1) * w.stingerPerWave;
    for (let i = 0; i < n; i++) list.push('stinger');
  }
  if (wave >= w.splitterFrom) {
    const n = (wave - w.splitterFrom + 1) * w.splitterPerWave;
    for (let i = 0; i < n; i++) list.push('splitter');
  }
  if (wave % w.bossEvery === 0) list.unshift('stormhead');
  // Shuffle so the wave never reads as a sorted list.
  return list;
}

export function startWave(world, wave) {
  world.wave = wave;
  world.spawnQueue = waveComposition(wave).sort(() => world.rng() - 0.5);
  // The boss always opens its wave, front and center.
  if (wave % CONFIG.waves.bossEvery === 0) {
    world.spawnQueue = world.spawnQueue.filter((k) => k !== 'stormhead');
    world.spawnQueue.unshift('stormhead');
    world.audio.boss();
  }
  world.spawnTimer = 0.8;
  world.waveBanner = 2.2;
  world.waveBannerText = wave % CONFIG.waves.bossEvery === 0
    ? 'WAVE ' + wave + ' — STORMHEAD'
    : 'WAVE ' + wave;
  world.audio.wave();
}

export function edgeSpawn(world, kind) {
  const a = CONFIG.arena;
  const side = Math.floor(world.rng() * 4);
  let x, y;
  if (side === 0) { x = a.x + 40 + world.rng() * (a.w - 80); y = a.y + 30; }
  else if (side === 1) { x = a.x + 40 + world.rng() * (a.w - 80); y = a.y + a.h - 30; }
  else if (side === 2) { x = a.x + 30; y = a.y + 40 + world.rng() * (a.h - 80); }
  else { x = a.x + a.w - 30; y = a.y + 40 + world.rng() * (a.h - 80); }
  // Never spawn on top of the player.
  const p = world.player;
  if (Math.hypot(x - p.x, y - p.y) < 190) {
    x = a.x + a.w - x + a.x; y = a.y + a.h - y + a.y;
  }
  spawnEnemy(world, kind, x, y);
}

export function updateWaves(world, dt) {
  if (world.state !== 'playing') return;
  if (world.spawnQueue.length > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      world.spawnTimer = CONFIG.waves.spawnInterval;
      edgeSpawn(world, world.spawnQueue.shift());
    }
  } else if (world.enemies.length === 0 && world.player.alive) {
    // Wave cleared: bonus scales with the wave, then the next one opens.
    const bonus = CONFIG.waves.clearBonus + world.wave * 50;
    world.addScore(bonus, world.player.x, world.player.y - 40, 'WAVE CLEAR +' + bonus);
    world.floaters.push({
      x: 640, y: 300, text: 'WAVE ' + world.wave + ' CLEAR', color: '#ffd166', life: 1.6,
    });
    startWave(world, world.wave + 1);
  }
}
