// VOID HARVEST — every sound and the music loop, synthesized live with WebAudio.
// No audio files: oscillators and noise buffers only, so the game stays fully offline.

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let musicTimer = null;
  let step = 0;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo, when = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, when = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  // A 16-step loop: driving bass on the beat, a sparse minor arpeggio above it.
  const BASS = [55, 0, 55, 0, 65.41, 0, 55, 0, 49, 0, 49, 0, 58.27, 0, 73.42, 0];
  const ARP = [220, 0, 261.63, 329.63, 0, 261.63, 220, 0, 196, 0, 246.94, 293.66, 0, 246.94, 196, 0];

  function musicStep() {
    if (!ctx || muted) return;
    const bass = BASS[step % 16];
    const arp = ARP[step % 16];
    if (bass) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = bass;
      gain.gain.setValueAtTime(0.5, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(musicGain);
      osc.start();
      osc.stop(ctx.currentTime + 0.24);
    }
    if (arp) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = arp * 2;
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
      osc.connect(gain);
      gain.connect(musicGain);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    }
    step += 1;
  }

  return {
    unlock() { ensure(); },
    startMusic() {
      if (!ensure() || musicTimer) return;
      step = 0;
      musicTimer = window.setInterval(musicStep, 140);
    },
    stopMusic() {
      if (musicTimer) { window.clearInterval(musicTimer); musicTimer = null; }
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    shoot() { tone(880, 0.08, 'square', 0.10, 220); },
    enemyHit() { tone(200, 0.05, 'triangle', 0.08, 120); },
    explode() { noise(0.35, 0.35, 900); tone(160, 0.3, 'sawtooth', 0.16, 40); },
    bigExplode() { noise(0.7, 0.5, 600); tone(110, 0.6, 'sawtooth', 0.22, 30); },
    pickup() { tone(660, 0.07, 'sine', 0.14, 990); tone(990, 0.09, 'sine', 0.12, 1320, 0.06); },
    powerup() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'triangle', 0.14, 0, i * 0.07)); },
    playerDown() { tone(320, 0.5, 'sawtooth', 0.25, 50); noise(0.5, 0.4, 500); },
    waveClear() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.16, 'triangle', 0.15, 0, i * 0.09)); },
    bossAlarm() { tone(98, 0.4, 'sawtooth', 0.22, 98); tone(98, 0.4, 'sawtooth', 0.22, 98, 0.45); },
    gameOver() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, 0, i * 0.22)); },
    buy() { tone(1200, 0.08, 'sine', 0.14, 1600); },
    denied() { tone(140, 0.15, 'square', 0.12, 90); },
  };
}
