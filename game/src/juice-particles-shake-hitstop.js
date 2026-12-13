// Juice: pooled particles (never allocated per frame), trauma shake, hit-stop, floating score.
export const reducedMotion = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const MAX = 420;
const pool = Array.from({ length: MAX }, () => ({ alive: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 3, color: "#fff", grav: 0, shape: 0 }));
let cursor = 0;
export function burst(x, y, count, colors, speed = 260, size = 4, grav = 520, shape = 0) {
  if (reducedMotion) count = Math.min(count, 4);
  for (let i = 0; i < count; i++) {
    const p = pool[cursor]; cursor = (cursor + 1) % MAX;
    const a = Math.random() * Math.PI * 2, s = speed * (0.25 + Math.random() * 0.95);
    p.alive = true; p.x = x; p.y = y; p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s - speed * 0.45;
    p.max = p.life = 0.45 + Math.random() * 0.75; p.size = size * (0.5 + Math.random());
    p.color = colors[(Math.random() * colors.length) | 0]; p.grav = grav; p.shape = shape;
  }
}
export function ringBurst(x, y, count, color) { // expanding memory rings when the lake learns
  if (reducedMotion) return;
  for (let i = 0; i < count; i++) {
    const p = pool[cursor]; cursor = (cursor + 1) % MAX;
    const a = (i / count) * Math.PI * 2;
    p.alive = true; p.x = x; p.y = y; p.vx = Math.cos(a) * 190; p.vy = Math.sin(a) * 70;
    p.max = p.life = 0.9; p.size = 5; p.color = color; p.grav = -60; p.shape = 1;
  }
}
export function updateParticles(dt) {
  for (const p of pool) {
    if (!p.alive) continue;
    p.life -= dt; if (p.life <= 0) { p.alive = false; continue; }
    p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt;
  }
}
export function drawParticles(ctx) {
  for (const p of pool) {
    if (!p.alive) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    if (p.shape === 1) { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.stroke(); }
    else if (p.shape === 2) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.x * 0.05); ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}
export const trauma = { value: 0, add(v) { if (!reducedMotion) this.value = Math.min(1, this.value + v); },
  decay(dt) { this.value = Math.max(0, this.value - dt * 1.6); },
  offset() { const s = this.value * this.value * 18; return [(Math.random() * 2 - 1) * s, (Math.random() * 2 - 1) * s * 0.7, (Math.random() * 2 - 1) * this.value * 0.03]; } };
export const hitStop = { left: 0, freeze(sec) { if (!reducedMotion) this.left = Math.max(this.left, sec); } };
const floats = [];
export function floatText(x, y, text, color = "#fff", size = 30) {
  floats.push({ x, y, text, color, size, life: 1.5 });
  if (floats.length > 24) floats.shift();
}
export function updateFloats(dt) { for (let i = floats.length - 1; i >= 0; i--) { floats[i].y -= 46 * dt; floats[i].life -= dt; if (floats[i].life <= 0) floats.splice(i, 1); } }
export function drawFloats(ctx) {
  ctx.textAlign = "center";
  for (const f of floats) {
    ctx.globalAlpha = Math.min(1, f.life * 1.6);
    ctx.font = `900 ${f.size}px system-ui, sans-serif`;
    ctx.lineWidth = 5; ctx.strokeStyle = "rgba(10,20,40,.75)"; ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
export const easeOutBack = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
