// Synthesized sound: every effect is built with WebAudio oscillators and
// filtered noise, so the game ships no audio files and loads nothing.
// Created lazily on the first user gesture (browsers block audio before it).
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, freq) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t);
  }

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    shoot() { tone(880, 0.07, 'square', 0.05, 320); },
    dash() { noise(0.16, 0.12, 2400); },
    explode() { noise(0.28, 0.22, 900); tone(160, 0.25, 'sawtooth', 0.10, 40); },
    hit() { tone(220, 0.12, 'sawtooth', 0.14, 70); noise(0.12, 0.14, 1200); },
    ember() { tone(1320, 0.09, 'sine', 0.07, 1760); },
    pickup() { tone(660, 0.1, 'sine', 0.09, 990); tone(990, 0.14, 'sine', 0.07, 1320); },
    wave() { tone(392, 0.16, 'triangle', 0.10, 523); tone(523, 0.22, 'triangle', 0.08, 784); },
    gameOver() { tone(392, 0.3, 'triangle', 0.10, 311); tone(311, 0.3, 'triangle', 0.10, 233); tone(233, 0.5, 'triangle', 0.10, 155); },
    boss() { tone(98, 0.4, 'sawtooth', 0.12, 65); noise(0.3, 0.1, 500); },
  };
}
