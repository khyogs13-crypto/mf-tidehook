// Procedural WebAudio: every sound is synthesized, pitch randomized +-10% so repeats never grate.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
const jitter = () => 0.9 + Math.random() * 0.2;
function tone(freq, dur, type = "sine", vol = 0.16, slideTo = null, delay = 0) {
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq * jitter(), t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo * jitter()), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.12, freq = 900, delay = 0) {
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + delay, len = Math.max(1, (c.sampleRate * dur) | 0);
  const buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = freq * jitter(); f.Q.value = 0.8;
  const g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
export const sfx = {
  cast() { noise(0.35, 0.1, 1600); tone(520, 0.3, "sine", 0.05, 980); },
  splash(big = false) { noise(big ? 0.5 : 0.25, big ? 0.22 : 0.12, 700); tone(220, 0.2, "sine", 0.08, 90); },
  nibble() { tone(880, 0.07, "triangle", 0.08); },
  bite() { tone(1320, 0.12, "square", 0.1); tone(1760, 0.16, "square", 0.09, null, 0.07); noise(0.2, 0.14, 1100); },
  hook() { tone(660, 0.14, "triangle", 0.16, 990); noise(0.18, 0.12, 2000); },
  reelTick(step = 0) { tone(700 + step * 40, 0.05, "triangle", 0.05); },
  surge() { noise(0.4, 0.16, 500); tone(180, 0.35, "sawtooth", 0.06, 90); },
  escape() { tone(720, 0.5, "sine", 0.16, 160); noise(0.45, 0.16, 600, 0.05); },
  memory() { tone(392, 0.4, "sine", 0.12); tone(311, 0.5, "sine", 0.12, null, 0.14); tone(466, 0.6, "sine", 0.1, null, 0.28); },
  catchFanfare(rarity = 0) { [523, 659, 784, 1046, 1318].slice(0, 3 + rarity).forEach((f, i) => tone(f, 0.32, "triangle", 0.15, null, i * 0.09)); noise(0.5, 0.1, 2400, 0.1); },
  coin() { tone(1568, 0.09, "square", 0.06); tone(2093, 0.16, "square", 0.06, null, 0.06); },
  buy() { tone(784, 0.12, "triangle", 0.14); tone(1175, 0.2, "triangle", 0.14, null, 0.09); },
  denied() { tone(196, 0.22, "square", 0.09, 147); },
  quest() { [659, 880, 1108].forEach((f, i) => tone(f, 0.26, "sine", 0.13, null, i * 0.1)); },
  click() { tone(990, 0.05, "triangle", 0.07); },
};
