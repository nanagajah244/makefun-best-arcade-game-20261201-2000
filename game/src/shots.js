// VOID HARVEST — deterministic screenshot scenes behind ?shot=cover|boss|upgrade|over.
// Each scene plays the real rules forward from a staged wave with a simple autopilot
// (aim at the nearest enemy, fire, flee what is close, chase salvage when it is safe),
// so the frame is what a real game looks like and the same seed always gives the same
// frame. Nothing here is a mock: the canvas is drawn by the game's own render code
// from live state the update loop produced.

import { ARENA, ENEMY_TYPES, WAVE_TABLE, SCORE } from './config.js';

export const SHOT_SCENES = ['cover', 'boss', 'upgrade', 'over'];

// What a run that honestly reached wave `n` would have banked: kill value from the
// waves already flown plus each wave's clear bonus. Used only to stage the demo state.
export function stagedScoreForWave(n) {
  let score = 0;
  for (let w = 1; w < n; w += 1) {
    const spec = WAVE_TABLE[w - 1];
    let avg = 0;
    for (const kind of spec.kinds) avg += ENEMY_TYPES[kind].score;
    avg /= spec.kinds.length;
    score += Math.round(spec.count * avg * 1.4) + SCORE.waveClearBonus;
  }
  return score;
}

function combatPilot(state) {
  const player = state.player;
  const input = state.input;
  if (!player.alive || state.screen !== 'play') {
    input.setPilotAxis({ x: 0, y: 0 });
    input.setPilotFiring(false);
    return;
  }
  // Aim at the nearest enemy and hold fire.
  let target = null;
  let best = Infinity;
  for (const e of state.enemies) {
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    if (d < best) { best = d; target = e; }
  }
  if (target) {
    input.mouse.x = target.x;
    input.mouse.y = target.y;
    input.setPilotFiring(true);
  } else {
    input.mouse.x = player.x;
    input.mouse.y = player.y - 120;
    input.setPilotFiring(false);
  }
  // Flee anything close, chase salvage when the way is clear, else hold the middle.
  let mx = 0;
  let my = 0;
  for (const e of state.enemies) {
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const d = Math.hypot(dx, dy);
    if (d < 120 && d > 1) {
      const w = (120 - d) / 120;
      mx += (dx / d) * w;
      my += (dy / d) * w;
    }
  }
  for (const b of state.enemyBullets) {
    const dx = player.x - b.x;
    const dy = player.y - b.y;
    const d = Math.hypot(dx, dy);
    if (d < 80 && d > 1) {
      const w = (80 - d) / 80;
      mx += (dx / d) * w * 1.4;
      my += (dy / d) * w * 1.4;
    }
  }
  if (mx === 0 && my === 0) {
    let salvage = null;
    let sb = Infinity;
    for (const s of state.drops.salvage) {
      const d = Math.hypot(s.x - player.x, s.y - player.y);
      if (d < sb) { sb = d; salvage = s; }
    }
    if (salvage && sb < 260) {
      mx = (salvage.x - player.x) / sb;
      my = (salvage.y - player.y) / sb;
    } else {
      mx = (ARENA.width / 2 - player.x) / 400;
      my = (ARENA.height / 2 + 40 - player.y) / 400;
    }
  }
  const len = Math.hypot(mx, my) || 1;
  input.setPilotAxis({ x: Math.max(-1, Math.min(1, mx / len)), y: Math.max(-1, Math.min(1, my / len)) });
}

export function buildShotScene(game, scene, rng) {
  const state = game.state;
  if (scene === 'cover') {
    // Mid-action on wave 6: motes, spinners, weavers and a bulwark tank, score climbing.
    game.startRun();
    game.skipToWave(6);
    state.score = stagedScoreForWave(6);
    state.salvage = 1100;
    state.combo = 4;
    state.comboTimer = 2.4;
    // Eleven seconds in: the wave is still raging, the pilot is mid-fight.
    game.simulate(14, combatPilot);
  } else if (scene === 'boss') {
    // The Rift Titan fight on wave 8, spread shot live, boss already bloodied.
    game.startRun();
    game.skipToWave(8);
    state.score = stagedScoreForWave(8);
    state.salvage = 1450;
    state.player.lives = 5;
    state.player.credits = 3;
    state.effects.spread = 9999;
    state.effects.overdrive = 9999;
    game.simulate(26, combatPilot);
  } else if (scene === 'upgrade') {
    // Wave 1 fought and cleared, the upgrade bay open with salvage to spend.
    game.startRun();
    game.simulate(50, combatPilot);
    if (state.screen === 'play') {
      state.director.spawnQueue.length = 0;
      state.enemies.length = 0;
      game.simulate(1, combatPilot);
    }
    state.salvage = Math.max(state.salvage, 1400);
    state.score = Math.max(state.score, stagedScoreForWave(2));
  } else if (scene === 'over') {
    // A run that ended on wave 6: final score, new high score, callsign entry.
    game.startRun();
    game.skipToWave(6);
    state.score = stagedScoreForWave(6);
    state.salvage = 900;
    state.kills = 87;
    state.bestCombo = 6;
    game.simulate(9, combatPilot);
    state.player.lives = 0;
    state.player.credits = 0;
    game.gameOver(false);
    state.enteringName = true;
    state.nameEntry = 'ACE';
  }
  // Freeze the pilot so the rendered frame is exactly the simulated one.
  state.input.setPilotAxis({ x: 0, y: 0 });
  state.input.setPilotFiring(false);
}
