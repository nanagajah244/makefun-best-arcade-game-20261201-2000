// VOID HARVEST — the nine enemy kinds and the three bosses: how each one moves,
// when it shoots, and what it drops when it dies. Bosses are big enemies with a
// named attack pattern (ring, spiral, fan) and a visible health bar of their own.

import { ARENA, ENEMY_TYPES, BOSSES } from './config.js';

let nextId = 1;

export function createEnemy(kind, x, y, wave, rng, bossIndex = -1) {
  const def = ENEMY_TYPES[kind];
  const hpScale = 1 + (wave - 1) * 0.12;
  const enemy = {
    id: nextId += 1,
    kind,
    name: def.name,
    x, y,
    vx: 0, vy: 0,
    radius: def.radius,
    hp: Math.round(def.hp * hpScale),
    maxHp: Math.round(def.hp * hpScale),
    speed: def.speed * rng.range(0.9, 1.1),
    score: def.score,
    color: def.color,
    shape: def.shape,
    contact: def.contact,
    shoots: !!def.shoots,
    aimed: !!def.aimed,
    splitsInto: def.splitsInto || null,
    splitCount: def.splitCount || 0,
    laysMines: !!def.laysMines,
    isBoss: kind === 'boss',
    bossIndex,
    bossName: bossIndex >= 0 ? BOSSES[bossIndex].name : null,
    bossPattern: bossIndex >= 0 ? BOSSES[bossIndex].pattern : null,
    tint: bossIndex >= 0 ? BOSSES[bossIndex].tint : def.color,
    t: rng.range(0, Math.PI * 2),
    shootCooldown: rng.range(1.2, 2.4),
    mineCooldown: rng.range(2.5, 4),
    phase: 0,
    spin: rng.range(-1.6, 1.6),
    seed: rng.range(0, 1000),
  };
  if (enemy.isBoss) {
    enemy.radius = 46;
    enemy.hp = BOSSES[bossIndex].hp;
    enemy.maxHp = BOSSES[bossIndex].hp;
    enemy.score = ENEMY_TYPES.boss.score + bossIndex * 2500;
  }
  return enemy;
}

function angleTo(enemy, px, py) { return Math.atan2(py - enemy.y, px - enemy.x); }

export function updateEnemy(enemy, player, dt, time, spawnBullet, spawnMine, rng) {
  enemy.t += dt;
  const toPlayer = angleTo(enemy, player.x, player.y);
  const distToPlayer = Math.hypot(player.x - enemy.x, player.y - enemy.y);

  switch (enemy.kind) {
    case 'mote': {
      enemy.vx = Math.cos(enemy.seed + enemy.t * 0.6) * enemy.speed;
      enemy.vy = Math.sin(enemy.seed * 2 + enemy.t * 0.8) * enemy.speed + 26;
      break;
    }
    case 'dart': {
      if (distToPlayer < 320) {
        enemy.vx = Math.cos(toPlayer) * enemy.speed;
        enemy.vy = Math.sin(toPlayer) * enemy.speed;
      } else {
        enemy.vx = Math.cos(enemy.seed) * enemy.speed * 0.4;
        enemy.vy = Math.sin(enemy.seed) * enemy.speed * 0.4 + 40;
      }
      break;
    }
    case 'spinner': {
      enemy.vx = Math.cos(toPlayer + Math.PI / 2) * enemy.speed * 0.7;
      enemy.vy = Math.sin(toPlayer + Math.PI / 2) * enemy.speed * 0.7 + 18;
      enemy.shootCooldown -= dt;
      if (enemy.shootCooldown <= 0 && distToPlayer < 460) {
        spawnBullet(enemy.x, enemy.y, toPlayer, 150, enemy.color, 5);
        enemy.shootCooldown = rng.range(1.6, 2.6);
      }
      break;
    }
    case 'splitter': {
      enemy.vx = Math.cos(toPlayer) * enemy.speed * 0.55;
      enemy.vy = Math.sin(toPlayer) * enemy.speed * 0.55 + 30;
      break;
    }
    case 'bulwark': {
      enemy.vx = Math.cos(toPlayer) * enemy.speed * 0.5;
      enemy.vy = 34;
      break;
    }
    case 'weaver': {
      const wobble = Math.sin(enemy.t * 4) * 140;
      enemy.vx = Math.cos(toPlayer) * enemy.speed * 0.4 + Math.cos(toPlayer + Math.PI / 2) * wobble;
      enemy.vy = Math.sin(toPlayer) * enemy.speed * 0.4 + 46;
      break;
    }
    case 'miner': {
      enemy.vx = Math.cos(enemy.seed + enemy.t * 0.5) * enemy.speed;
      enemy.vy = 30;
      enemy.mineCooldown -= dt;
      if (enemy.mineCooldown <= 0) {
        spawnMine(enemy.x, enemy.y);
        enemy.mineCooldown = rng.range(3, 5);
      }
      break;
    }
    case 'stinger': {
      const want = 300;
      const radial = distToPlayer > want + 30 ? 1 : distToPlayer < want - 30 ? -1 : 0;
      enemy.vx = Math.cos(toPlayer) * radial * enemy.speed + Math.cos(toPlayer + Math.PI / 2) * 60;
      enemy.vy = Math.sin(toPlayer) * radial * enemy.speed + Math.sin(toPlayer + Math.PI / 2) * 60;
      enemy.shootCooldown -= dt;
      if (enemy.shootCooldown <= 0 && distToPlayer < 560) {
        spawnBullet(enemy.x, enemy.y, toPlayer, 260, '#ff3d5a', 6);
        enemy.shootCooldown = rng.range(1.8, 2.8);
      }
      break;
    }
    case 'boss': {
      updateBoss(enemy, player, dt, time, spawnBullet, rng);
      break;
    }
    default:
      enemy.vy = 30;
  }

  enemy.x += enemy.vx * dt;
  enemy.y += enemy.vy * dt;
  const m = enemy.radius + 6;
  if (enemy.x < m) { enemy.x = m; enemy.vx = Math.abs(enemy.vx); }
  if (enemy.x > ARENA.width - m) { enemy.x = ARENA.width - m; enemy.vx = -Math.abs(enemy.vx); }
  if (enemy.y > ARENA.height - m) { enemy.y = ARENA.height - m; enemy.vy = -Math.abs(enemy.vy) * 0.5; }
  if (enemy.y < 70 + m && enemy.kind !== 'boss') { enemy.y = 70 + m; enemy.vy = Math.abs(enemy.vy); }
}

function updateBoss(boss, player, dt, time, spawnBullet, rng) {
  // Bosses hover near the top, strafe side to side, and fire their named pattern.
  const targetY = 150;
  boss.vx = Math.cos(boss.t * 0.7) * 90;
  boss.vy = (targetY - boss.y) * 0.6;
  boss.shootCooldown -= dt;
  if (boss.shootCooldown <= 0) {
    const toPlayer = angleTo(boss, player.x, player.y);
    if (boss.bossPattern === 'ring') {
      const n = 12;
      for (let i = 0; i < n; i += 1) spawnBullet(boss.x, boss.y, (i / n) * Math.PI * 2, 130, boss.tint, 6);
      boss.shootCooldown = 2.2;
    } else if (boss.bossPattern === 'spiral') {
      for (let k = 0; k < 3; k += 1) {
        spawnBullet(boss.x, boss.y, boss.t * 2.4 + (k * Math.PI * 2) / 3, 170, boss.tint, 6);
      }
      boss.shootCooldown = 0.28;
    } else {
      for (let k = -2; k <= 2; k += 1) {
        spawnBullet(boss.x, boss.y, toPlayer + k * 0.16, 240, boss.tint, 6);
      }
      boss.shootCooldown = 1.4;
    }
    boss.phase = (boss.phase + 1) % 4;
  }
  // Enraged below half health: the pattern comes faster and the boss drifts lower.
  if (boss.hp < boss.maxHp / 2) {
    boss.shootCooldown *= 0.985;
    boss.vy += 12 * dt;
  }
}

export function bossHealthFraction(boss) {
  return Math.max(0, boss.hp / boss.maxHp);
}
