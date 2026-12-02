// EMBERFALL — entry point. Owns the loop, the state machine (title,
// playing, paused, game over), the best-score save, and the ?shot=
// screenshot scenes. All gameplay lives in entities.js, waves.js and
// render.js; this file only wires them together.
import { CONFIG } from './config.js';
import { randSeed } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld } from './world.js';
import { startWave, updateWaves } from './waves.js';
import {
  updatePlayer, updateEnemies, updateBullets, updateEmbers,
  updatePickups, updateParticles, collide,
} from './entities.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = params.has('seed') ? Number(params.get('seed')) >>> 0 : randSeed();
const shot = params.get('shot');

const audio = createAudio();
const input = createInput(canvas);
const world = createWorld(seed, audio);

// Debug handle for automated play-testing (harmless in the shipped game):
// window.__emberfall exposes the world so a test can start a game, move the
// ship and read the score without pretending to be a player.
window.__emberfall = { world, startGame, input };
try {
  world.best = Number(localStorage.getItem('emberfall-best') || 0) || 0;
} catch { world.best = 0; }

function saveBest() {
  if (world.score > world.best) {
    world.best = world.score;
    try { localStorage.setItem('emberfall-best', String(world.best)); } catch { /* private mode */ }
  }
}

function startGame() {
  audio.unlock();
  world.reset();
  world.state = 'playing';
  startWave(world, 1);
}

function endGame() {
  world.state = 'gameover';
  saveBest();
}

// A staged screenshot scene: fixed setup, then a few simulated steps so
// motion (particles, embers, bullets) reads as a live moment.
if (shot) {
  applyShot(world, shot);
  // Freeze the scene's clock partway so twinkles and bobs look alive.
  world.time = 1.35;
  const step = 1 / 60;
  for (let i = 0; i < 40; i++) {
    if (world.state === 'playing') {
      updateEnemies(world, step);
      updateBullets(world, step);
      updateEmbers(world, step);
      updateParticles(world, step);
    }
  }
  render(ctx, world);
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    tick(dt);
    render(ctx, world);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function tick(dt) {
  world.time += dt;
  world.shakeMag = Math.max(0, world.shakeMag - CONFIG.shake.decay * dt);
  world.waveBanner = Math.max(0, world.waveBanner - dt);
  for (const f of world.floaters) {
    f.life -= dt;
    f.y -= 34 * dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);

  if (world.state === 'title') {
    if (input.mouse.down || input.wasPressed('enter') || input.wasPressed(' ')) {
      input.consume('enter'); input.consume(' ');
      startGame();
    }
    updateParticles(world, dt);
    return;
  }

  if (world.state === 'gameover') {
    if (input.wasPressed('r') || input.mouse.down || input.wasPressed('enter')) {
      input.consume('r'); input.consume('enter');
      startGame();
    }
    updateParticles(world, dt);
    updateEnemies(world, dt);
    return;
  }

  if (world.state === 'playing') {
    if (input.wasPressed('p')) { input.consume('p'); world.state = 'paused'; return; }
    if (input.wasPressed('m')) { input.consume('m'); audio.toggleMute(); }

    // Combo decays once the player stops collecting embers.
    if (world.comboTimer > 0) {
      world.comboTimer -= dt;
      if (world.comboTimer <= 0) {
        world.combo = 0;
        world.comboMult = 1;
      }
    }

    updatePlayer(world, dt, input);
    updateEnemies(world, dt);
    updateBullets(world, dt);
    updateEmbers(world, dt);
    updatePickups(world, dt);
    updateParticles(world, dt);
    collide(world);
    updateWaves(world, dt);

    if (!world.player.alive) endGame();
    return;
  }

  if (world.state === 'paused') {
    if (input.wasPressed('p')) { input.consume('p'); world.state = 'playing'; }
  }
}
