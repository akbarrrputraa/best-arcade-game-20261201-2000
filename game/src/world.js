// World: the single state object every system reads and writes — score,
// combo, wave, entities, particles, floaters, shake, and the starfield.
// The loop in main.js drives it; entities.js and waves.js mutate it.
import { CONFIG } from './config.js';
import { makeRng } from './random.js';
import { createPlayer } from './entities.js';

export function createWorld(seed, audio) {
  const rng = makeRng(seed);
  const stars = [];
  const colors = ['#ffffff', '#cfe8ff', '#ffd166', '#c77dff'];
  for (let i = 0; i < 130; i++) {
    stars.push({
      x: rng() * CONFIG.width, y: rng() * CONFIG.height,
      r: 0.6 + rng() * 1.7, a: 0.25 + rng() * 0.6,
      c: colors[Math.floor(rng() * colors.length)],
      tw: 0.5 + rng() * 2, ph: rng() * 6.28,
    });
  }
  const titleEmbers = [];
  for (let i = 0; i < 26; i++) {
    titleEmbers.push({ x: rng() * CONFIG.width, y: rng() * CONFIG.height, r: 2 + rng() * 3, ph: rng() * 6.28 });
  }

  const world = {
    rng, audio,
    time: 0,
    state: 'title', // title | playing | paused | gameover
    score: 0,
    best: 0,
    wave: 0,
    combo: 0,
    comboMult: 1,
    comboTimer: 0,
    player: createPlayer(),
    enemies: [],
    bullets: [],
    embers: [],
    pickups: [],
    particles: [],
    floaters: [],
    spawnQueue: [],
    spawnTimer: 0,
    waveBanner: 0,
    waveBannerText: '',
    shakeMag: 0,
    stars, titleEmbers,

    addScore(n, x, y, label) {
      this.score += n;
      if (label && x !== undefined) {
        this.floaters.push({ x, y: y - 18, text: label, color: '#ffd166', life: 1.0 });
      }
    },
    shake(mag) {
      this.shakeMag = Math.min(16, Math.max(this.shakeMag, mag));
    },
    reset() {
      this.score = 0;
      this.wave = 0;
      this.combo = 0;
      this.comboMult = 1;
      this.comboTimer = 0;
      this.player = createPlayer();
      this.enemies = [];
      this.bullets = [];
      this.embers = [];
      this.pickups = [];
      this.particles = [];
      this.floaters = [];
      this.spawnQueue = [];
      this.shakeMag = 0;
      this.waveBanner = 0;
    },
  };
  return world;
}
