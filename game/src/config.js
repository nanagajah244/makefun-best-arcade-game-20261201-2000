// VOID HARVEST — every tunable number, enemy, power-up, upgrade and wave lives here.
// One file, one job: the balance sheet. Nothing here draws or updates; it only declares.

export const ARENA = { width: 960, height: 640 };
export const HUD = { height: 64 };

export const PLAYER = {
  radius: 14,
  speed: 300,
  fireInterval: 0.16,
  bulletSpeed: 620,
  bulletDamage: 1,
  maxHull: 3,
  startLives: 3,
  startCredits: 3,
  respawnSeconds: 1.2,
  invulnerableSeconds: 2.0,
};

export const COMBO = { windowSeconds: 3.0, maxMultiplier: 8 };

// Nine enemy kinds. `score` is base salvage; `hp` scales a little per wave in waves.js.
export const ENEMY_TYPES = {
  mote:     { name: 'MOTE',     hp: 1, speed: 55,  radius: 13, score: 50,  color: '#7df9ff', shape: 'diamond',  contact: 1 },
  dart:     { name: 'DART',     hp: 1, speed: 210, radius: 11, score: 80,  color: '#ff5d8f', shape: 'dart',     contact: 1 },
  spinner:  { name: 'SPINNER',  hp: 2, speed: 85,  radius: 15, score: 120, color: '#ffb347', shape: 'gear',     contact: 1, shoots: true },
  splitter: { name: 'SPLITTER', hp: 2, speed: 70,  radius: 17, score: 110, color: '#b6ff5d', shape: 'hex',      contact: 1, splitsInto: 'mote', splitCount: 2 },
  bulwark:  { name: 'BULWARK',  hp: 8, speed: 38,  radius: 24, score: 250, color: '#c77dff', shape: 'shield',   contact: 2 },
  weaver:   { name: 'WEAVER',   hp: 2, speed: 120, radius: 12, score: 140, color: '#5dfff2', shape: 'wave',     contact: 1 },
  miner:    { name: 'MINER',    hp: 3, speed: 60,  radius: 14, score: 160, color: '#ff8a5d', shape: 'mine',     contact: 1, laysMines: true },
  stinger:  { name: 'STINGER',  hp: 2, speed: 95,  radius: 12, score: 180, color: '#ff3d5a', shape: 'sting',    contact: 1, shoots: true, aimed: true },
  boss:     { name: 'BOSS',     hp: 90, speed: 46, radius: 44, score: 5000, color: '#ff2e63', shape: 'boss',     contact: 3, shoots: true },
};

export const BOSSES = [
  { wave: 4,  name: 'HIVE QUEEN',      tint: '#ff2e63', hp: 90,  pattern: 'ring' },
  { wave: 8,  name: 'RIFT TITAN',      tint: '#c77dff', hp: 150, pattern: 'spiral' },
  { wave: 12, name: 'VOID SOVEREIGN',  tint: '#ffb347', hp: 220, pattern: 'fan' },
];

// Seven power-ups. `weight` is the drop-table weight; `duration` is 0 for instant ones.
export const POWERUPS = {
  rapid:    { name: 'RAPID FIRE',  color: '#ffe14d', weight: 20, duration: 12, blurb: 'Fire rate x2 for 12s' },
  spread:   { name: 'SPREAD SHOT', color: '#5dfff2', weight: 18, duration: 12, blurb: '3-way shots for 12s' },
  shield:   { name: 'AEGIS SHIELD',color: '#7df9ff', weight: 16, duration: 10, blurb: 'Blocks one hit for 10s' },
  magnet:   { name: 'MAGNET CORE', color: '#b6ff5d', weight: 14, duration: 12, blurb: 'Salvage flies to you' },
  overdrive:{ name: 'OVERDRIVE',   color: '#ff5d8f', weight: 12, duration: 10, blurb: 'Double score for 10s' },
  bomb:     { name: 'NOVA BOMB',   color: '#ffffff', weight: 10, duration: 0,  blurb: 'Detonates every enemy' },
  life:     { name: 'EXTRA SHIP',  color: '#ff8a5d', weight: 4,  duration: 0,  blurb: '+1 life (max 5)' },
};

// Six between-wave upgrades bought with salvage in the upgrade bay.
export const UPGRADES = [
  { id: 'damage', name: 'HEAVY ROUNDS',  cost: 400,  max: 5, blurb: '+1 bullet damage' },
  { id: 'firerate', name: 'TRIGGER MOTOR', cost: 350, max: 5, blurb: 'Fire 12% faster' },
  { id: 'speed',  name: 'ION THRUSTERS', cost: 300,  max: 4, blurb: '+10% move speed' },
  { id: 'hull',   name: 'HULL PLATING',  cost: 450,  max: 3, blurb: '+1 max hull' },
  { id: 'magnet', name: 'TRACTOR ARRAY', cost: 250,  max: 3, blurb: '+60% pickup radius' },
  { id: 'salvage', name: 'SCRAP SIFTER', cost: 300,  max: 4, blurb: '+15% salvage value' },
];

export const WAVES_TOTAL = 12;
export const BOSS_EVERY = 4;

// Wave roster: which kinds spawn, how many, and how fast they arrive (seconds between spawns).
// Later waves mix more kinds and tighter intervals; bosses ride on waves 4, 8 and 12.
export const WAVE_TABLE = [
  { kinds: ['mote'],                                   count: 10, interval: 1.15 },
  { kinds: ['mote', 'dart'],                           count: 14, interval: 1.00 },
  { kinds: ['mote', 'dart', 'weaver'],                 count: 18, interval: 0.90 },
  { kinds: ['mote', 'dart', 'spinner'],                count: 16, interval: 0.85, boss: 0 },
  { kinds: ['dart', 'weaver', 'splitter'],             count: 22, interval: 0.80 },
  { kinds: ['mote', 'spinner', 'bulwark', 'weaver'],   count: 24, interval: 0.75 },
  { kinds: ['dart', 'splitter', 'miner', 'spinner'],   count: 26, interval: 0.70 },
  { kinds: ['weaver', 'bulwark', 'stinger', 'miner'],  count: 24, interval: 0.65, boss: 1 },
  { kinds: ['dart', 'stinger', 'splitter', 'bulwark'], count: 28, interval: 0.60 },
  { kinds: ['spinner', 'miner', 'stinger', 'weaver'],  count: 30, interval: 0.55 },
  { kinds: ['dart', 'bulwark', 'stinger', 'splitter'], count: 32, interval: 0.50 },
  { kinds: ['mote', 'dart', 'spinner', 'bulwark', 'stinger', 'miner'], count: 30, interval: 0.45, boss: 2 },
];

export const SCORE = {
  salvagePickup: 25,
  waveClearBonus: 500,
  bossBonus: 2000,
  noHitWaveBonus: 750,
};

export const COLORS = {
  background: '#05060f',
  arenaEdge: '#1b2a4a',
  grid: '#0d1730',
  hudText: '#e8f6ff',
  hudDim: '#7d8fb3',
  accent: '#ffe14d',
  danger: '#ff3d5a',
  player: '#5dfff2',
};

export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  fire: ['Space'],
  pause: ['KeyP', 'Escape'],
  start: ['Enter', 'Space'],
  bomb: ['KeyB', 'ShiftLeft'],
};
