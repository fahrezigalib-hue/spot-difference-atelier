// Tiny WebAudio synth: no files, no network. Created lazily on first user gesture
// so the browser never blocks it; every call is a no-op while muted or unavailable.
let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch { return null; }
  return ctx;
}

function tone(freq, at, dur, type, gain) {
  const ac = ensure();
  if (!ac || muted) return;
  const t = ac.currentTime + at;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain || 0.14, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.05);
}

export const sfx = {
  found() { tone(880, 0, 0.16, 'sine', 0.16); tone(1318, 0.09, 0.22, 'sine', 0.14); },
  miss() { tone(196, 0, 0.2, 'triangle', 0.12); tone(147, 0.07, 0.24, 'triangle', 0.1); },
  hint() { tone(1174, 0, 0.14, 'sine', 0.1); tone(1568, 0.1, 0.18, 'sine', 0.09); },
  click() { tone(660, 0, 0.07, 'triangle', 0.07); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.34, 'sine', 0.15)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.18, 0.36, 'triangle', 0.12)); },
  tick() { tone(1046, 0, 0.05, 'square', 0.035); },
};
