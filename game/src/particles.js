// VOID HARVEST — sparks, debris, floating score popups and the drifting starfield.
// Purely cosmetic: nothing here changes the score, the waves or the player's fate.

import { ARENA } from './config.js';

export function createParticles(rng) {
  const sparks = [];
  const texts = [];
  const stars = [];
  for (let i = 0; i < 90; i += 1) {
    stars.push({
      x: rng.range(0, ARENA.width),
      y: rng.range(0, ARENA.height),
      size: rng.range(0.6, 2.2),
      speed: rng.range(4, 22),
      twinkle: rng.range(0, Math.PI * 2),
    });
  }

  return {
    stars,
    burst(x, y, color, count, speed = 160) {
      for (let i = 0; i < count; i += 1) {
        const a = rng.angle();
        const v = rng.range(speed * 0.3, speed);
        sparks.push({
          x, y,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          life: rng.range(0.3, 0.8), maxLife: 0.8,
          size: rng.range(1.5, 3.5), color,
        });
      }
    },
    ring(x, y, color, count = 26) {
      for (let i = 0; i < count; i += 1) {
        const a = (i / count) * Math.PI * 2;
        sparks.push({
          x, y,
          vx: Math.cos(a) * 220, vy: Math.sin(a) * 220,
          life: 0.6, maxLife: 0.6,
          size: 2.5, color,
        });
      }
    },
    popup(x, y, text, color = '#e8f6ff') {
      texts.push({ x, y, text, color, life: 1.0 });
    },
    update(dt) {
      for (let i = sparks.length - 1; i >= 0; i -= 1) {
        const s = sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.96;
        s.vy *= 0.96;
        s.life -= dt;
        if (s.life <= 0) sparks.splice(i, 1);
      }
      for (let i = texts.length - 1; i >= 0; i -= 1) {
        const t = texts[i];
        t.y -= 42 * dt;
        t.life -= dt;
        if (t.life <= 0) texts.splice(i, 1);
      }
      for (const star of stars) {
        star.y += star.speed * dt;
        star.twinkle += dt * 2;
        if (star.y > ARENA.height + 4) {
          star.y = -4;
          star.x = rng.range(0, ARENA.width);
        }
      }
    },
    drawBackground(ctx, time) {
      ctx.fillStyle = '#05060f';
      ctx.fillRect(0, 0, ARENA.width, ARENA.height);
      for (const star of stars) {
        const alpha = 0.35 + 0.3 * Math.sin(star.twinkle + time);
        ctx.globalAlpha = Math.max(0.1, alpha);
        ctx.fillStyle = '#cfe6ff';
        ctx.fillRect(star.x, star.y, star.size, star.size);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#0d1730';
      ctx.lineWidth = 1;
      for (let x = 120; x < ARENA.width; x += 120) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ARENA.height); ctx.stroke();
      }
      for (let y = 106; y < ARENA.height; y += 106) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ARENA.width, y); ctx.stroke();
      }
    },
    draw(ctx) {
      for (const s of sparks) {
        ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
        ctx.fillStyle = s.color;
        ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'center';
      ctx.font = 'bold 15px monospace';
      for (const t of texts) {
        ctx.globalAlpha = Math.min(1, t.life * 1.6);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
      }
      ctx.globalAlpha = 1;
    },
  };
}
