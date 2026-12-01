// VOID HARVEST — power-up drops, salvage pickups, and the between-wave upgrade bay.
// Kills drop salvage (the score currency) and sometimes a power-up; between waves the
// player spends salvage on six permanent upgrades, then launches the next wave.

import { ARENA, POWERUPS, UPGRADES } from './config.js';

export function createDrops() {
  return { powerups: [], salvage: [], mines: [] };
}

export function dropLoot(drops, x, y, enemy, rng) {
  // Every kill pays salvage; bigger kills pay more of it.
  const shards = enemy.isBoss ? 10 : enemy.score >= 200 ? 3 : 1;
  for (let i = 0; i < shards; i += 1) {
    drops.salvage.push({
      x: x + rng.range(-14, 14),
      y: y + rng.range(-14, 14),
      vx: rng.range(-40, 40),
      vy: rng.range(-20, 60),
      value: 25,
      t: rng.range(0, Math.PI * 2),
      life: 14,
    });
  }
  // One roll per kill against the weighted power-up table.
  const roll = rng.next();
  let acc = 0;
  const totalWeight = Object.values(POWERUPS).reduce((s, p) => s + p.weight, 0);
  const target = roll * totalWeight;
  for (const [id, def] of Object.entries(POWERUPS)) {
    acc += def.weight;
    if (target <= acc) {
      const dropChance = id === 'life' ? 0.35 : 0.14;
      if (rng.chance(dropChance)) {
        drops.powerups.push({ id, x, y, vx: rng.range(-20, 20), vy: 46, t: 0, life: 12 });
      }
      return;
    }
  }
}

export function updateDrops(drops, player, dt, time, onSalvage, onPowerup, magnetActive) {
  for (let i = drops.salvage.length - 1; i >= 0; i -= 1) {
    const s = drops.salvage[i];
    s.t += dt;
    const dx = player.x - s.x;
    const dy = player.y - s.y;
    const d = Math.hypot(dx, dy);
    const pull = magnetActive ? player.magnetRadius * 2.4 : player.magnetRadius;
    if (player.alive && d < pull) {
      s.vx += (dx / (d || 1)) * 900 * dt;
      s.vy += (dy / (d || 1)) * 900 * dt;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vx *= 0.94;
    s.vy *= 0.94;
    s.life -= dt;
    if (player.alive && d < player.radius + 12) {
      onSalvage(s.value);
      drops.salvage.splice(i, 1);
      continue;
    }
    if (s.life <= 0) drops.salvage.splice(i, 1);
  }
  for (let i = drops.powerups.length - 1; i >= 0; i -= 1) {
    const p = drops.powerups[i];
    p.t += dt;
    p.y += p.vy * dt;
    p.x += p.vx * dt + Math.sin(p.t * 3) * 12 * dt;
    p.life -= dt;
    const d = Math.hypot(player.x - p.x, player.y - p.y);
    if (player.alive && d < player.radius + 18) {
      onPowerup(p.id);
      drops.powerups.splice(i, 1);
      continue;
    }
    if (p.life <= 0 || p.y > ARENA.height + 20) drops.powerups.splice(i, 1);
  }
}

// The upgrade bay: six upgrades, each with levels and a rising cost. Returns the bought
// upgrade id, or null when the player cannot afford it or it is maxed out.
export function buyUpgrade(state, id) {
  const def = UPGRADES.find((u) => u.id === id);
  if (!def) return null;
  const level = state.upgrades[id] || 0;
  if (level >= def.max) return null;
  const cost = def.cost * (level + 1);
  if (state.salvage < cost) return null;
  state.salvage -= cost;
  state.upgrades[id] = level + 1;
  return id;
}

export function upgradeCost(id, level) {
  const def = UPGRADES.find((u) => u.id === id);
  if (!def) return 0;
  return def.cost * (level + 1);
}

// Apply the owned upgrade levels to the player's live stats (called on buy and on wave start).
export function applyUpgrades(player, upgrades) {
  player.damage = 1 + (upgrades.damage || 0);
  player.fireInterval = 0.16 * Math.pow(0.88, upgrades.firerate || 0);
  player.speed = 300 * (1 + 0.10 * (upgrades.speed || 0));
  player.maxHull = 3 + (upgrades.hull || 0);
  player.magnetRadius = 90 * (1 + 0.6 * (upgrades.magnet || 0));
  player.salvageBonus = 0.15 * (upgrades.salvage || 0);
}
