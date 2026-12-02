// EMBERFALL tuning: every number the game balances on lives here, so a
// balance pass touches one file and nothing else.
export const CONFIG = {
  width: 1280,
  height: 800,
  // Arena: the ship flies inside this rectangle, drawn as a faint fence.
  arena: { x: 36, y: 96, w: 1208, h: 640 },

  player: {
    radius: 15,
    accel: 2600,
    maxSpeed: 340,
    drag: 3.2,
    fireInterval: 0.14,
    bulletSpeed: 720,
    bulletDamage: 1,
    dashSpeed: 950,
    dashTime: 0.16,
    dashCooldown: 1.5,
    dashDamage: 2,
    invulnTime: 2.0,
    maxHulls: 3,
  },

  // Combo: each ember collected raises the multiplier; it decays when the
  // player stops collecting. Risk pays: embers grabbed near an enemy are
  // worth 50% more ("BRAVE").
  combo: { max: 8, decayDelay: 4.0, braveRadius: 130, braveBonus: 0.5 },

  enemies: {
    mote:    { hp: 1, speed: 95,  radius: 15, score: 50,  embers: 1, color: '#ff5d73' },
    stinger: { hp: 2, speed: 70,  radius: 17, score: 120, embers: 2, color: '#c77dff' },
    splitter:{ hp: 4, speed: 55,  radius: 26, score: 200, embers: 3, color: '#ffb020' },
    shard:   { hp: 1, speed: 170, radius: 10, score: 30,  embers: 1, color: '#ff9e5d' },
    stormhead: { hp: 26, speed: 42, radius: 44, score: 1500, embers: 8, color: '#ff2e63' },
  },
  stingerShotInterval: 2.4,
  stingerShotSpeed: 210,
  enemyBulletRadius: 6,

  embers: { value: 25, life: 6.0, magnetRadius: 130, collectRadius: 26 },

  pickups: {
    dropChance: 0.09,
    life: 9.0,
    shieldTime: 0,
    spreadTime: 12,
    rapidTime: 8,
  },

  waves: {
    // Wave n spawns: motes grow, stingers from wave 2, splitters from 3,
    // every 5th wave is a Stormhead boss wave with an escort.
    moteBase: 5, motePerWave: 3,
    stingerFrom: 2, stingerPerWave: 1,
    splitterFrom: 3, splitterPerWave: 1,
    bossEvery: 5,
    spawnInterval: 0.55,
    clearBonus: 250,
  },

  particles: { max: 420 },
  shake: { hit: 9, death: 14, decay: 30 },
};
