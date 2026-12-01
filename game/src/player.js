// VOID HARVEST — the player's salvage skiff: movement, aiming, firing, hull and lives.
// The ship answers the same frame the keys do; death is always the player's own mistake,
// never a hidden timer: hull hits, contact and enemy fire are all visible on screen.

import { ARENA, PLAYER } from './config.js';

export function createPlayer() {
  return {
    x: ARENA.width / 2,
    y: ARENA.height / 2 + 60,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    hull: PLAYER.maxHull,
    maxHull: PLAYER.maxHull,
    lives: PLAYER.startLives,
    credits: PLAYER.startCredits,
    fireCooldown: 0,
    invulnerableUntil: 0,
    respawnAt: 0,
    alive: true,
    speed: PLAYER.speed,
    damage: PLAYER.bulletDamage,
    fireInterval: PLAYER.fireInterval,
    magnetRadius: 90,
    salvageBonus: 0,
    thrust: 0,
  };
}

export function resetPlayerForWave(player) {
  player.x = ARENA.width / 2;
  player.y = ARENA.height / 2 + 60;
  player.vx = 0;
  player.vy = 0;
  player.angle = -Math.PI / 2;
  player.alive = true;
  player.fireCooldown = 0;
}

export function updatePlayer(player, input, dt, time, fireBullets) {
  if (!player.alive) return;
  const axis = input.axis();
  const targetVx = axis.x * player.speed;
  const targetVy = axis.y * player.speed;
  const blend = 1 - Math.pow(0.0001, dt);
  player.vx += (targetVx - player.vx) * blend;
  player.vy += (targetVy - player.vy) * blend;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  const margin = player.radius + 4;
  player.x = Math.max(margin, Math.min(ARENA.width - margin, player.x));
  player.y = Math.max(margin + 40, Math.min(ARENA.height - margin, player.y));
  player.thrust = Math.min(1, Math.hypot(player.vx, player.vy) / player.speed);

  const dx = input.mouse.x - player.x;
  const dy = input.mouse.y - player.y;
  if (dx * dx + dy * dy > 4) player.angle = Math.atan2(dy, dx);

  player.fireCooldown -= dt;
  if (input.firing() && player.fireCooldown <= 0) {
    fireBullets(player);
    player.fireCooldown = player.fireInterval;
  }
}

export function playerIsInvulnerable(player, time) {
  return time < player.invulnerableUntil;
}

// Returns 'dead' when the hull gives out, 'hit' when a shield/hull point absorbs it.
export function damagePlayer(player, amount, time) {
  if (!player.alive || playerIsInvulnerable(player, time)) return 'none';
  player.hull -= amount;
  player.invulnerableUntil = time + PLAYER.invulnerableSeconds;
  if (player.hull <= 0) {
    player.alive = false;
    player.respawnAt = time + PLAYER.respawnSeconds;
    return 'dead';
  }
  return 'hit';
}

// A lost ship costs one life. Lives spent: one credit buys a fresh set of three ships.
// No lives and no credits left: the run is over.
export function spendLife(player, time) {
  player.lives -= 1;
  if (player.lives > 0) {
    player.hull = player.maxHull;
    player.alive = true;
    player.invulnerableUntil = time + PLAYER.invulnerableSeconds;
    resetPlayerForWave(player);
    return true;
  }
  if (player.credits > 0) {
    player.credits -= 1;
    player.lives = PLAYER.startLives;
    player.hull = player.maxHull;
    player.alive = true;
    player.invulnerableUntil = time + PLAYER.invulnerableSeconds;
    resetPlayerForWave(player);
    return true;
  }
  return false;
}
