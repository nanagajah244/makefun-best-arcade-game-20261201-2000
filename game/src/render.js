// VOID HARVEST — every pixel: the arena, the ships, the bullets, the HUD and every
// screen (title, upgrade bay, pause, game over). The HUD is the contract: score at the
// top, lives and credits in a corner, the wave number, and the final score on game over.

import { ARENA, HUD, POWERUPS, UPGRADES, WAVES_TOTAL } from './config.js';
import { bossHealthFraction } from './enemies.js';
import { upgradeCost } from './powerups.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_UPGRADE = 'upgrade';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

function drawShip(ctx, x, y, angle, color, radius, thrust) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(radius + 6, 0);
  ctx.lineTo(-radius * 0.8, -radius * 0.75);
  ctx.lineTo(-radius * 0.35, 0);
  ctx.lineTo(-radius * 0.8, radius * 0.75);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#05060f';
  ctx.beginPath();
  ctx.arc(radius * 0.15, 0, radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  if (thrust > 0.15) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-radius * 0.8, -radius * 0.3);
    ctx.lineTo(-radius - 10 - thrust * 14, 0);
    ctx.lineTo(-radius * 0.8, radius * 0.3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawEnemyShape(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.fillStyle = e.color;
  ctx.strokeStyle = e.color;
  ctx.lineWidth = 2;
  const r = e.radius;
  const pulse = 1 + 0.08 * Math.sin(time * 5 + e.seed);
  switch (e.shape) {
    case 'diamond':
      ctx.rotate(e.t * 0.8);
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.8, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.8, 0);
      ctx.closePath(); ctx.fill();
      break;
    case 'dart':
      ctx.rotate(Math.atan2(e.vy, e.vx));
      ctx.beginPath();
      ctx.moveTo(r + 4, 0); ctx.lineTo(-r, -r * 0.6); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(-r, r * 0.6);
      ctx.closePath(); ctx.fill();
      break;
    case 'gear':
      ctx.rotate(e.t * 1.5);
      for (let i = 0; i < 8; i += 1) {
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-2, -r - 3, 4, 7);
      }
      ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#05060f';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'hex':
      ctx.rotate(e.t * 0.5);
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath(); ctx.fill();
      break;
    case 'shield':
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2); ctx.stroke();
      break;
    case 'wave':
      ctx.beginPath();
      for (let i = 0; i <= 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        const rr = r * (0.75 + 0.25 * Math.sin(a * 3 + e.t * 6));
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
      break;
    case 'mine':
      ctx.rotate(e.t * 0.7);
      ctx.fillRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
      ctx.fillStyle = '#05060f';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2); ctx.fill();
      break;
    case 'sting':
      ctx.rotate(Math.atan2(e.vy, e.vx));
      ctx.beginPath();
      ctx.moveTo(r + 6, 0); ctx.lineTo(-r * 0.5, -r * 0.7); ctx.lineTo(-r, 0); ctx.lineTo(-r * 0.5, r * 0.7);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(r * 0.2, 0, 3, 0, Math.PI * 2); ctx.fill();
      break;
    case 'boss': {
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2 + e.t * 0.4;
        const rr = i % 2 === 0 ? r : r * 0.62;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#05060f';
      ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = e.tint;
      ctx.beginPath(); ctx.arc(-r * 0.16, -6, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.16, -6, 6, 0, Math.PI * 2); ctx.fill();
      break;
    }
    default:
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Enemy health pips for anything tougher than one hit.
  if (e.maxHp > 1 && !e.isBoss) {
    const w = e.radius * 2;
    ctx.fillStyle = '#1b2a4a';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 10, w, 4);
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 10, w * (e.hp / e.maxHp), 4);
  }
}

function drawHud(ctx, state) {
  const { score, salvage, wave, player, combo, comboTimer, boss } = state;
  ctx.fillStyle = 'rgba(5, 6, 15, 0.85)';
  ctx.fillRect(0, 0, ARENA.width, HUD.height);
  ctx.fillStyle = '#1b2a4a';
  ctx.fillRect(0, HUD.height, ARENA.width, 2);

  // Lives + credits, top-left corner.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7d8fb3';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('SHIPS', 14, 20);
  for (let i = 0; i < Math.max(0, player.lives); i += 1) {
    drawShip(ctx, 30 + i * 24, 40, -Math.PI / 2, '#5dfff2', 8, 0);
  }
  ctx.fillStyle = '#ffe14d';
  ctx.fillText(`CREDITS ${String(player.credits).padStart(2, '0')}`, 14, 58);

  // Score, top centre, biggest text on screen.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7d8fb3';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('SCORE', ARENA.width / 2, 18);
  ctx.fillStyle = '#e8f6ff';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(String(score).padStart(7, '0'), ARENA.width / 2, 48);
  if (combo > 1) {
    ctx.fillStyle = combo >= 5 ? '#ff5d8f' : '#ffe14d';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`COMBO x${combo}  ${comboTimer.toFixed(1)}s`, ARENA.width / 2, 62);
  }

  // Wave, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7d8fb3';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('WAVE', ARENA.width - 14, 20);
  ctx.fillStyle = '#e8f6ff';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(`${wave} / ${WAVES_TOTAL}`, ARENA.width - 14, 48);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`SALVAGE ${salvage}`, ARENA.width - 14, 62);

  // Hull bar under the score, and the boss bar when a boss is up.
  const hullW = 150;
  ctx.fillStyle = '#1b2a4a';
  ctx.fillRect(ARENA.width / 2 - hullW / 2, HUD.height + 6, hullW, 5);
  ctx.fillStyle = player.hull <= 1 ? '#ff3d5a' : '#5dfff2';
  ctx.fillRect(ARENA.width / 2 - hullW / 2, HUD.height + 6, hullW * (player.hull / player.maxHull), 5);
  if (boss) {
    const bw = 420;
    ctx.textAlign = 'center';
    ctx.fillStyle = boss.tint;
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`⚠ ${boss.bossName} ⚠`, ARENA.width / 2, HUD.height + 30);
    ctx.fillStyle = '#1b2a4a';
    ctx.fillRect(ARENA.width / 2 - bw / 2, HUD.height + 36, bw, 8);
    ctx.fillStyle = boss.tint;
    ctx.fillRect(ARENA.width / 2 - bw / 2, HUD.height + 36, bw * bossHealthFraction(boss), 8);
  }
}

function drawActiveEffects(ctx, effects, time) {
  const names = Object.entries(effects)
    .filter(([, until]) => until > time)
    .map(([id]) => POWERUPS[id].name);
  if (names.length === 0) return;
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px monospace';
  names.forEach((name, i) => {
    ctx.fillStyle = '#0d1730';
    ctx.fillRect(14, ARENA.height - 30 - i * 22, 170, 18);
    ctx.fillStyle = '#5dfff2';
    ctx.fillText(`▸ ${name}`, 20, ARENA.height - 17 - i * 22);
  });
}

function centerText(ctx, text, y, font, color) {
  ctx.textAlign = 'center';
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.fillText(text, ARENA.width / 2, y);
}

export function drawTitle(ctx, scores, time) {
  const bob = Math.sin(time * 1.4) * 6;
  centerText(ctx, 'VOID HARVEST', 150 + bob, 'bold 64px monospace', '#5dfff2');
  centerText(ctx, '12 WAVES  ·  9 ENEMY TYPES  ·  BOSS EVERY 4TH WAVE  ·  7 POWER-UPS', 190, 'bold 15px monospace', '#ffe14d');
  centerText(ctx, 'Salvage the void. Spend it between waves. Survive all twelve.', 220, '14px monospace', '#e8f6ff');
  centerText(ctx, 'WASD / ARROWS — fly      MOUSE — aim      HOLD CLICK / SPACE — fire', 268, 'bold 14px monospace', '#7d8fb3');
  centerText(ctx, 'B — nova bomb      P — pause      M — mute', 292, '13px monospace', '#7d8fb3');
  centerText(ctx, '▶  CLICK OR PRESS ENTER TO LAUNCH  ◀', 340 + Math.sin(time * 4) * 3, 'bold 18px monospace', '#ffffff');
  if (scores.length > 0) {
    centerText(ctx, '— HALL OF FAME —', 400, 'bold 14px monospace', '#ffb347');
    scores.slice(0, 5).forEach((s, i) => {
      centerText(ctx, `${i + 1}. ${s.name}   ${String(s.score).padStart(7, '0')}   WAVE ${s.wave}`, 426 + i * 22, '13px monospace', '#e8f6ff');
    });
  }
  centerText(ctx, 'An original arcade game — no cabinet, no clone, just the void.', 600, '12px monospace', '#5a6b8c');
}

export function drawUpgradeBay(ctx, state, time) {
  centerText(ctx, `WAVE ${state.wave} CLEAR`, 110, 'bold 34px monospace', '#5dfff2');
  centerText(ctx, `WAVE BONUS +${state.lastWaveBonus}   ·   SALVAGE ${state.salvage}   ·   SCORE ${state.score}`, 142, 'bold 15px monospace', '#ffe14d');
  centerText(ctx, 'UPGRADE BAY — click an upgrade or press 1–6, then launch the next wave', 172, '13px monospace', '#7d8fb3');
  const boxW = 640;
  const boxH = 52;
  const startY = 200;
  UPGRADES.forEach((def, i) => {
    const y = startY + i * (boxH + 8);
    const level = state.upgrades[def.id] || 0;
    const maxed = level >= def.max;
    const cost = upgradeCost(def.id, level);
    const afford = !maxed && state.salvage >= cost;
    ctx.fillStyle = afford ? '#12244a' : '#0a1122';
    ctx.fillRect(ARENA.width / 2 - boxW / 2, y, boxW, boxH);
    ctx.strokeStyle = afford ? '#5dfff2' : '#1b2a4a';
    ctx.lineWidth = 1;
    ctx.strokeRect(ARENA.width / 2 - boxW / 2, y, boxW, boxH);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8f6ff';
    ctx.font = 'bold 15px monospace';
    ctx.fillText(`${i + 1}. ${def.name}`, ARENA.width / 2 - boxW / 2 + 16, y + 22);
    ctx.fillStyle = '#7d8fb3';
    ctx.font = '13px monospace';
    ctx.fillText(def.blurb, ARENA.width / 2 - boxW / 2 + 16, y + 42);
    ctx.textAlign = 'right';
    ctx.fillStyle = maxed ? '#5dfff2' : afford ? '#ffe14d' : '#5a6b8c';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(maxed ? 'MAXED ✓' : `LV ${level}/${def.max}  —  ${cost} SALVAGE`, ARENA.width / 2 + boxW / 2 - 16, y + 30);
  });
  const launchY = startY + UPGRADES.length * (boxH + 8) + 18;
  const pulse = 0.75 + 0.25 * Math.sin(time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffe14d';
  ctx.fillRect(ARENA.width / 2 - 190, launchY, 380, 44);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#05060f';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(state.wave >= WAVES_TOTAL ? 'FINISH THE RUN ▶' : `LAUNCH WAVE ${state.wave + 1} ▶`, ARENA.width / 2, launchY + 29);
  state.upgradeLayout = { startY, boxH, boxW, launchY };
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(5, 6, 15, 0.72)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  centerText(ctx, 'PAUSED', 280, 'bold 48px monospace', '#e8f6ff');
  centerText(ctx, 'P or ESC to resume — your run waits for you', 330, '15px monospace', '#7d8fb3');
}

export function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(5, 6, 15, 0.78)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  centerText(ctx, 'GAME OVER', 150, 'bold 56px monospace', '#ff3d5a');
  centerText(ctx, state.won ? 'ALL 12 WAVES CLEARED — THE VOID IS YOURS' : `THE VOID TOOK YOUR SHIP ON WAVE ${state.wave}`, 195, 'bold 15px monospace', '#ffe14d');
  centerText(ctx, 'FINAL SCORE', 250, 'bold 13px monospace', '#7d8fb3');
  centerText(ctx, String(state.score).padStart(7, '0'), 300, 'bold 52px monospace', '#e8f6ff');
  centerText(ctx, `WAVE REACHED ${state.wave} / ${WAVES_TOTAL}   ·   KILLS ${state.kills}   ·   BEST COMBO x${state.bestCombo}`, 340, '14px monospace', '#e8f6ff');
  if (state.enteringName) {
    centerText(ctx, 'NEW HIGH SCORE! ENTER YOUR CALLSIGN:', 390, 'bold 15px monospace', '#5dfff2');
    centerText(ctx, `${state.nameEntry}_`, 424, 'bold 28px monospace', '#ffffff');
    centerText(ctx, 'Type letters, ENTER to save', 452, '13px monospace', '#7d8fb3');
  } else {
    centerText(ctx, '— HALL OF FAME —', 395, 'bold 14px monospace', '#ffb347');
    state.scores.slice(0, 5).forEach((s, i) => {
      const isNew = state.newScoreIndex === i;
      centerText(ctx, `${i + 1}. ${s.name}   ${String(s.score).padStart(7, '0')}   WAVE ${s.wave}`, 421 + i * 22, '13px monospace', isNew ? '#ffe14d' : '#e8f6ff');
    });
    centerText(ctx, 'ENTER — play again      T — title screen', 560, 'bold 15px monospace', '#ffffff');
  }
}

export function render(ctx, state, time) {
  ctx.save();
  if (state.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  state.particles.drawBackground(ctx, time);

  // Mines (hazards) under everything else.
  for (const mine of state.drops.mines) {
    ctx.fillStyle = '#ff8a5d';
    ctx.beginPath();
    ctx.arc(mine.x, mine.y, 7 + Math.sin(time * 6 + mine.t) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#05060f';
    ctx.beginPath(); ctx.arc(mine.x, mine.y, 3, 0, Math.PI * 2); ctx.fill();
  }

  // Salvage shards and power-up capsules.
  for (const s of state.drops.salvage) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.t);
    ctx.fillStyle = '#ffe14d';
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }
  for (const p of state.drops.powerups) {
    const def = POWERUPS[p.id];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#05060f';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(p.id === 'life' ? '+1' : '★', 0, 5);
    ctx.restore();
    ctx.fillStyle = def.color;
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(def.name, p.x, p.y + 26);
  }

  // Enemy bullets (red orbs) and player bullets (cyan streaks).
  for (const b of state.enemyBullets) {
    ctx.fillStyle = b.color;
    ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
  }
  for (const b of state.bullets) {
    ctx.strokeStyle = '#5dfff2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.016, b.y - b.vy * 0.016);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Enemies, then the player (blinking while invulnerable).
  for (const e of state.enemies) drawEnemyShape(ctx, e, time);
  if (state.player.alive && state.screen === SCREEN_PLAY) {
    const blink = state.player.invulnerableUntil > time && Math.floor(time * 12) % 2 === 0;
    if (!blink) {
      drawShip(ctx, state.player.x, state.player.y, state.player.angle, '#5dfff2', state.player.radius, state.player.thrust);
      if (state.effects.shield > time) {
        ctx.strokeStyle = 'rgba(125, 249, 255, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(state.player.x, state.player.y, state.player.radius + 10, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  // Mouse aim reticle.
  if (state.screen === SCREEN_PLAY && state.player.alive) {
    ctx.strokeStyle = 'rgba(232, 246, 255, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(state.input.mouse.x, state.input.mouse.y, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(state.input.mouse.x - 13, state.input.mouse.y);
    ctx.lineTo(state.input.mouse.x - 5, state.input.mouse.y);
    ctx.moveTo(state.input.mouse.x + 5, state.input.mouse.y);
    ctx.lineTo(state.input.mouse.x + 13, state.input.mouse.y);
    ctx.moveTo(state.input.mouse.x, state.input.mouse.y - 13);
    ctx.lineTo(state.input.mouse.x, state.input.mouse.y - 5);
    ctx.moveTo(state.input.mouse.x, state.input.mouse.y + 5);
    ctx.lineTo(state.input.mouse.x, state.input.mouse.y + 13);
    ctx.stroke();
  }

  state.particles.draw(ctx);
  ctx.restore();

  // Wave banner, floating over the arena for two seconds after a wave starts.
  if (state.screen === SCREEN_PLAY && time - state.director.bannerAt < 2.2) {
    const alpha = Math.min(1, (2.2 - (time - state.director.bannerAt)) / 0.6);
    ctx.globalAlpha = alpha;
    centerText(ctx, state.director.bannerText, 300, 'bold 30px monospace', '#ffe14d');
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, state);
  drawActiveEffects(ctx, state.effects, time);

  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state.scores, time);
  else if (state.screen === SCREEN_UPGRADE) drawUpgradeBay(ctx, state, time);
  else if (state.screen === SCREEN_PAUSE) drawPause(ctx);
  else if (state.screen === SCREEN_OVER) drawGameOver(ctx, state);
}
