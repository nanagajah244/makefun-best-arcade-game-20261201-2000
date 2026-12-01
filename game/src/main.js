// VOID HARVEST — the state machine and the loop: title → play → upgrade bay → play …
// → game over. Collisions, scoring, the combo clock, bombs and the high-score entry
// all live here; the how of each piece lives in its own file.

import { ARENA, COMBO, HUD, PLAYER, POWERUPS, SCORE, WAVES_TOTAL } from './config.js';
import { makeRng } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createParticles } from './particles.js';
import { createPlayer, updatePlayer, damagePlayer, spendLife, resetPlayerForWave } from './player.js';
import { updateEnemy, createEnemy } from './enemies.js';
import { createWaveDirector, startWave, updateWaves, waveIsClear, isBossWave } from './waves.js';
import { createDrops, dropLoot, updateDrops, buyUpgrade, applyUpgrades } from './powerups.js';
import { loadScores, qualifies, saveScore } from './storage.js';
import { render, SCREEN_TITLE, SCREEN_PLAY, SCREEN_UPGRADE, SCREEN_PAUSE, SCREEN_OVER } from './render.js';
import { buildShotScene, SHOT_SCENES } from './shots.js';

const BULLET_RADIUS = 4;

export function createGame(canvas, seed) {
  const rng = makeRng(seed >>> 0 || (Date.now() % 2147483647));
  const input = createInput(canvas);
  const audio = createAudio();
  const particles = createParticles(rng);

  const state = {
    screen: SCREEN_TITLE,
    score: 0,
    salvage: 0,
    wave: 0,
    kills: 0,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    bombs: 1,
    lastWaveBonus: 0,
    upgrades: {},
    effects: { rapid: 0, spread: 0, shield: 0, magnet: 0, overdrive: 0 },
    player: createPlayer(),
    enemies: [],
    bullets: [],
    enemyBullets: [],
    drops: createDrops(),
    director: createWaveDirector(),
    particles,
    input,
    audio,
    shake: 0,
    time: 0,
    won: false,
    scores: loadScores(),
    enteringName: false,
    nameEntry: '',
    newScoreIndex: -1,
    hitThisWave: false,
    upgradeLayout: null,
    boss: null,
  };

  function fireBullets(player) {
    const spread = state.effects.spread > state.time;
    const rapid = state.effects.rapid > state.time;
    const angles = spread ? [-0.16, 0, 0.16] : [0];
    for (const off of angles) {
      const a = player.angle + off;
      state.bullets.push({
        x: player.x + Math.cos(a) * (player.radius + 8),
        y: player.y + Math.sin(a) * (player.radius + 8),
        vx: Math.cos(a) * PLAYER.bulletSpeed,
        vy: Math.sin(a) * PLAYER.bulletSpeed,
        damage: player.damage,
        radius: BULLET_RADIUS,
      });
    }
    if (!rapid) audio.shoot();
    else audio.shoot();
  }

  function spawnEnemyBullet(x, y, angle, speed, color, radius) {
    state.enemyBullets.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, radius, color });
  }

  function spawnMine(x, y) {
    if (state.drops.mines.length >= 12) return;
    state.drops.mines.push({ x, y, t: 0, life: 20 });
  }

  function addScore(base, x, y) {
    const mult = state.combo > 1 ? state.combo : 1;
    const overdrive = state.effects.overdrive > state.time ? 2 : 1;
    const gained = base * mult * overdrive;
    state.score += gained;
    if (x !== undefined) particles.popup(x, y, `+${gained}`, overdrive === 2 ? '#ff5d8f' : '#e8f6ff');
    return gained;
  }

  function registerKill(enemy) {
    state.kills += 1;
    state.combo = Math.min(COMBO.maxMultiplier, state.combo + 1);
    state.comboTimer = COMBO.windowSeconds;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
    addScore(enemy.score, enemy.x, enemy.y);
    particles.burst(enemy.x, enemy.y, enemy.color, enemy.isBoss ? 60 : 16, enemy.isBoss ? 260 : 160);
    if (enemy.isBoss) {
      audio.bigExplode();
      state.shake = 18;
      state.score += SCORE.bossBonus;
      particles.popup(enemy.x, enemy.y - 30, `BOSS BONUS +${SCORE.bossBonus}`, '#ffe14d');
      state.boss = null;
    } else {
      audio.explode();
      state.shake = Math.max(state.shake, 5);
    }
    dropLoot(state.drops, enemy.x, enemy.y, enemy, rng);
  }

  function killEnemyAt(index) {
    const enemy = state.enemies[index];
    state.enemies.splice(index, 1);
    registerKill(enemy);
    if (enemy.splitsInto) {
      for (let i = 0; i < enemy.splitCount; i += 1) {
        state.enemies.push(createEnemy(enemy.splitsInto, enemy.x + (i - 0.5) * 30, enemy.y, state.wave, rng));
      }
    }
  }

  function onSalvage(value) {
    const gained = Math.round(value * (1 + state.player.salvageBonus));
    state.salvage += gained;
    state.score += SCORE.salvagePickup;
    audio.pickup();
  }

  function onPowerup(id) {
    const def = POWERUPS[id];
    audio.powerup();
    particles.popup(state.player.x, state.player.y - 26, def.name, def.color);
    if (id === 'bomb') {
      state.bombs += 1;
      return;
    }
    if (id === 'life') {
      state.player.lives = Math.min(5, state.player.lives + 1);
      return;
    }
    state.effects[id] = state.time + def.duration;
  }

  function detonateBomb() {
    if (state.bombs <= 0 || state.screen !== SCREEN_PLAY) return;
    state.bombs -= 1;
    audio.bigExplode();
    state.shake = 22;
    particles.ring(state.player.x, state.player.y, '#ffffff', 40);
    for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = state.enemies[i];
      if (enemy.isBoss) {
        enemy.hp -= 25;
        if (enemy.hp <= 0) killEnemyAt(i);
      } else {
        killEnemyAt(i);
      }
    }
    state.enemyBullets.length = 0;
    state.drops.mines.length = 0;
  }

  function playerDies() {
    audio.playerDown();
    particles.burst(state.player.x, state.player.y, '#5dfff2', 40, 240);
    particles.ring(state.player.x, state.player.y, '#ff3d5a', 30);
    state.shake = 20;
    state.combo = 0;
    state.comboTimer = 0;
    state.enemyBullets.length = 0;
  }

  function gameOver(won) {
    state.won = won;
    state.screen = SCREEN_OVER;
    audio.stopMusic();
    audio.gameOver();
    if (qualifies(state.score, state.scores)) {
      state.enteringName = true;
      state.nameEntry = '';
    } else {
      state.enteringName = false;
    }
  }

  function startRun() {
    state.score = 0;
    state.salvage = 0;
    state.wave = 0;
    state.kills = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.bestCombo = 0;
    state.bombs = 1;
    state.lastWaveBonus = 0;
    state.upgrades = {};
    state.effects = { rapid: 0, spread: 0, shield: 0, magnet: 0, overdrive: 0 };
    state.player = createPlayer();
    state.enemies = [];
    state.bullets = [];
    state.enemyBullets = [];
    state.drops = createDrops();
    state.director = createWaveDirector();
    state.boss = null;
    state.enteringName = false;
    state.newScoreIndex = -1;
    applyUpgrades(state.player, state.upgrades);
    state.screen = SCREEN_PLAY;
    audio.unlock();
    audio.startMusic();
    startWave(state.director, 1, state.time, rng);
    state.wave = 1;
    if (isBossWave(1)) audio.bossAlarm();
  }

  function openUpgradeBay() {
    const bonus = SCORE.waveClearBonus + (state.hitThisWave ? 0 : SCORE.noHitWaveBonus);
    state.lastWaveBonus = bonus;
    state.score += bonus;
    state.screen = SCREEN_UPGRADE;
    state.hitThisWave = false;
    audio.waveClear();
  }

  function launchNextWave() {
    if (state.wave >= WAVES_TOTAL) {
      gameOver(true);
      return;
    }
    applyUpgrades(state.player, state.upgrades);
    resetPlayerForWave(state.player);
    state.screen = SCREEN_PLAY;
    startWave(state.director, state.wave + 1, state.time, rng);
    state.wave = state.director.wave;
    if (isBossWave(state.wave)) audio.bossAlarm();
  }

  function collide(a, b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    const r = a.radius + b.radius;
    return dx * dx + dy * dy < r * r;
  }

  function updatePlay(dt) {
    const player = state.player;
    const time = state.time;

    if (player.alive && player.respawnAt > 0 && time >= player.respawnAt) {
      player.respawnAt = 0;
      if (!spendLife(player, time)) {
        gameOver(false);
        return;
      }
      audio.powerup();
    }

    updatePlayer(player, input, dt, time, fireBullets);
    updateWaves(state.director, state.enemies, time, dt, rng);
    state.boss = state.enemies.find((e) => e.isBoss) || null;

    if (input.pressedBomb()) detonateBomb();

    // Bullets move and hit enemies.
    for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
      const b = state.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < 0 || b.x > ARENA.width || b.y < HUD.height || b.y > ARENA.height) {
        state.bullets.splice(i, 1);
        continue;
      }
      for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
        const e = state.enemies[j];
        if (collide(b, e)) {
          e.hp -= b.damage;
          particles.burst(b.x, b.y, e.color, 3, 90);
          audio.enemyHit();
          state.bullets.splice(i, 1);
          if (e.hp <= 0) killEnemyAt(j);
          break;
        }
      }
    }

    // Enemies move, shoot, and touch the player.
    for (const e of state.enemies) {
      updateEnemy(e, player, dt, time, spawnEnemyBullet, spawnMine, rng);
      if (player.alive && collide(e, player)) {
        const result = damagePlayer(player, e.contact, time);
        if (result === 'hit') {
          state.hitThisWave = true;
          particles.burst(player.x, player.y, '#ff3d5a', 14, 180);
          state.shake = 10;
        } else if (result === 'dead') {
          playerDies();
        }
      }
    }

    // Enemy bullets and mines.
    for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
      const b = state.enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < 0 || b.x > ARENA.width || b.y < HUD.height || b.y > ARENA.height) {
        state.enemyBullets.splice(i, 1);
        continue;
      }
      if (player.alive && collide(b, player)) {
        state.enemyBullets.splice(i, 1);
        if (state.effects.shield > time) {
          state.effects.shield = 0;
          particles.ring(player.x, player.y, '#7df9ff', 18);
          audio.enemyHit();
          continue;
        }
        const result = damagePlayer(player, 1, time);
        if (result === 'hit') {
          state.hitThisWave = true;
          state.shake = 10;
        } else if (result === 'dead') {
          playerDies();
        }
      }
    }
    for (let i = state.drops.mines.length - 1; i >= 0; i -= 1) {
      const m = state.drops.mines[i];
      m.t += dt;
      m.life -= dt;
      if (m.life <= 0) { state.drops.mines.splice(i, 1); continue; }
      if (player.alive && Math.hypot(player.x - m.x, player.y - m.y) < player.radius + 9) {
        state.drops.mines.splice(i, 1);
        particles.burst(m.x, m.y, '#ff8a5d', 18, 200);
        const result = damagePlayer(player, 1, time);
        if (result === 'hit') state.hitThisWave = true;
        else if (result === 'dead') playerDies();
      }
    }

    updateDrops(state.drops, player, dt, time, onSalvage, onPowerup, state.effects.magnet > time);

    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }
    state.shake = Math.max(0, state.shake - dt * 30);
    particles.update(dt);

    if (waveIsClear(state.director)) {
      if (state.wave >= WAVES_TOTAL) gameOver(true);
      else openUpgradeBay();
    }
  }

  function updateTitle(dt) {
    particles.update(dt);
    if (input.pressedStart() || input.consumeClick()) {
      audio.unlock();
      startRun();
    }
  }

  function updateUpgrade(dt) {
    particles.update(dt);
    for (let n = 1; n <= 6; n += 1) {
      if (input.pressedNumber(n)) {
        const id = ['damage', 'firerate', 'speed', 'hull', 'magnet', 'salvage'][n - 1];
        if (buyUpgrade(state, id)) {
          audio.buy();
          applyUpgrades(state.player, state.upgrades);
        } else audio.denied();
      }
    }
    const click = input.consumeClick();
    if (click && state.upgradeLayout) {
      const { startY, boxH, boxW, launchY } = state.upgradeLayout;
      const left = ARENA.width / 2 - boxW / 2;
      if (click.x >= left && click.x <= left + boxW) {
        for (let i = 0; i < 6; i += 1) {
          const y = startY + i * (boxH + 8);
          if (click.y >= y && click.y <= y + boxH) {
            const id = ['damage', 'firerate', 'speed', 'hull', 'magnet', 'salvage'][i];
            if (buyUpgrade(state, id)) {
              audio.buy();
              applyUpgrades(state.player, state.upgrades);
            } else audio.denied();
            break;
          }
        }
      }
      if (click.y >= launchY && click.y <= launchY + 44 && click.x >= ARENA.width / 2 - 190 && click.x <= ARENA.width / 2 + 190) {
        launchNextWave();
      }
    }
    if (input.pressedStart()) launchNextWave();
  }

  function updateOver(dt) {
    particles.update(dt);
    if (state.enteringName) {
      return; // The key handler below collects the callsign letters.
    }
    if (input.pressedStart()) {
      state.screen = SCREEN_TITLE;
      state.scores = loadScores();
      return;
    }
    if (input.mouse.clicked) {
      state.screen = SCREEN_TITLE;
      state.scores = loadScores();
    }
  }

  function onKeyForName(event) {
    if (!state.enteringName) return;
    if (event.key === 'Enter' && state.nameEntry.length > 0) {
      state.scores = saveScore(state.nameEntry, state.score, state.wave);
      state.newScoreIndex = state.scores.findIndex((s) => s.score === state.score && s.name === state.nameEntry.toUpperCase());
      state.enteringName = false;
      return;
    }
    if (event.key === 'Backspace') {
      state.nameEntry = state.nameEntry.slice(0, -1);
      return;
    }
    if (/^[a-zA-Z0-9]$/.test(event.key) && state.nameEntry.length < 6) {
      state.nameEntry += event.key.toUpperCase();
    }
  }
  window.addEventListener('keydown', onKeyForName);

  function update(dt) {
    state.time += dt;
    if (input.pressedPause() && (state.screen === SCREEN_PLAY || state.screen === SCREEN_PAUSE)) {
      state.screen = state.screen === SCREEN_PLAY ? SCREEN_PAUSE : SCREEN_PLAY;
    }
    if (input.pressedKey('KeyM')) audio.toggleMute();
    if (state.screen === SCREEN_PLAY) updatePlay(dt);
    else if (state.screen === SCREEN_TITLE) updateTitle(dt);
    else if (state.screen === SCREEN_UPGRADE) updateUpgrade(dt);
    else if (state.screen === SCREEN_OVER) updateOver(dt);
    else if (state.screen === SCREEN_PAUSE) particles.update(dt);
    input.endFrame();
  }

  return {
    state,
    update,
    draw(ctx) { render(ctx, state, state.time); },
    startRun,
    gameOver,
    // Deterministic scene helpers for shots.js: jump to a wave, then step the real
    // update loop forward in fixed 1/60s steps with a pilot function steering input.
    skipToWave(n) {
      state.enemies = [];
      state.bullets = [];
      state.enemyBullets = [];
      state.drops = createDrops();
      resetPlayerForWave(state.player);
      state.player.alive = true;
      state.player.hull = state.player.maxHull;
      state.screen = SCREEN_PLAY;
      startWave(state.director, n, state.time, rng);
      state.wave = n;
    },
    simulate(seconds, pilot) {
      const steps = Math.round(seconds * 60);
      for (let i = 0; i < steps; i += 1) {
        if (pilot) pilot(state);
        update(1 / 60);
        if (state.screen === SCREEN_OVER) break;
      }
    },
    applyShot(scene) { buildShotScene(this, scene, rng); },
  };
}

export function boot(canvas) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || 1337);
  const game = createGame(canvas, seed);
  const ctx = canvas.getContext('2d');
  canvas.width = ARENA.width;
  canvas.height = ARENA.height;

  if (shot && SHOT_SCENES.includes(shot)) {
    // Deterministic screenshot scene: run the real rules forward with an autopilot,
    // draw exactly one frame, and stop — the screenshot is the same every run.
    game.applyShot(shot);
    game.draw(ctx);
    return game;
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.update(dt);
    game.draw(ctx);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return game;
}
