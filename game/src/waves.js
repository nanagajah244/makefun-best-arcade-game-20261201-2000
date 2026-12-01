// VOID HARVEST — the wave director: 12 waves, escalating spawn tables, a boss on
// every 4th wave, and the between-wave breather that opens the upgrade bay.
// A wave is clear when nothing is left to spawn and nothing is left alive.

import { ARENA, WAVE_TABLE, WAVES_TOTAL, BOSS_EVERY } from './config.js';
import { createEnemy } from './enemies.js';

export function createWaveDirector() {
  return {
    wave: 0,
    spawnQueue: [],
    spawnTimer: 0,
    spawnInterval: 1,
    bossSpawned: false,
    bossIndex: -1,
    state: 'idle', // idle | spawning | fighting | clear
    bannerAt: 0,
    bannerText: '',
    waveStartAt: 0,
  };
}

export function isBossWave(wave) { return wave % BOSS_EVERY === 0; }

export function startWave(director, wave, time, rng) {
  const spec = WAVE_TABLE[wave - 1];
  director.wave = wave;
  director.spawnQueue = [];
  for (let i = 0; i < spec.count; i += 1) {
    director.spawnQueue.push(rng.pick(spec.kinds));
  }
  director.spawnInterval = spec.interval;
  director.spawnTimer = 0.6;
  director.bossSpawned = false;
  director.bossIndex = typeof spec.boss === 'number' ? spec.boss : -1;
  director.state = 'spawning';
  director.waveStartAt = time;
  director.bannerAt = time;
  director.bannerText = isBossWave(wave)
    ? `WAVE ${wave} — ${['HIVE QUEEN', 'RIFT TITAN', 'VOID SOVEREIGN'][director.bossIndex]} APPROACHES`
    : `WAVE ${wave}`;
}

export function updateWaves(director, enemies, time, dt, rng) {
  if (director.state !== 'spawning' && director.state !== 'fighting') return;
  if (director.spawnQueue.length > 0) {
    director.spawnTimer -= dt;
    if (director.spawnTimer <= 0) {
      director.spawnTimer = director.spawnInterval * rng.range(0.8, 1.2);
      const kind = director.spawnQueue.shift();
      const x = rng.range(50, ARENA.width - 50);
      const y = rng.range(90, 180);
      enemies.push(createEnemy(kind, x, y, director.wave, rng));
      // The boss rides in once the regulars are mostly out.
      if (director.bossIndex >= 0 && !director.bossSpawned && director.spawnQueue.length <= 4) {
        director.bossSpawned = true;
        enemies.push(createEnemy('boss', ARENA.width / 2, 130, director.wave, rng, director.bossIndex));
      }
    }
  } else if (director.state === 'spawning') {
    director.state = 'fighting';
  }
  if (director.spawnQueue.length === 0 && enemies.length === 0 && director.state !== 'clear') {
    director.state = 'clear';
  }
}

export function waveIsClear(director) { return director.state === 'clear'; }
export function wavesRemaining(director) { return WAVES_TOTAL - director.wave; }
