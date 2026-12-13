// Rendering: painted lake, angler on the dock, patterned fish, and the translucent
// "remembered" ghost fish that circle after every escape — the twist, visible at a glance.
import { clamp, lerp } from "./juice-particles-shake-hitstop.js";

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export function panel(ctx, x, y, w, h, fill = "rgba(8,22,44,.88)") {
  ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.28)"; ctx.lineWidth = 2; ctx.stroke();
}
export function label(ctx, text, x, y, size = 20, color = "#fff", align = "left", weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`; ctx.textAlign = align;
  ctx.lineWidth = 4; ctx.strokeStyle = "rgba(6,16,34,.55)"; ctx.strokeText(text, x, y);
  ctx.fillStyle = color; ctx.fillText(text, x, y);
}

export function drawFish(ctx, x, y, len, sp, flip = 1, alpha = 1, wiggle = 0, ghost = false) {
  const h = len * 0.42;
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1); ctx.globalAlpha = alpha;
  ctx.rotate(Math.sin(wiggle) * 0.08);
  // tail
  ctx.fillStyle = sp.accent;
  ctx.beginPath(); ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.72, -h * 0.75 + Math.sin(wiggle * 2) * 6, -len * 0.68, 0);
  ctx.quadraticCurveTo(-len * 0.72, h * 0.75 + Math.sin(wiggle * 2) * 6, -len * 0.42, 0); ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, sp.color); grad.addColorStop(1, sp.accent);
  ctx.fillStyle = ghost ? "rgba(190,220,255,.55)" : grad;
  ctx.beginPath(); ctx.ellipse(0, 0, len / 2, h / 2, 0, 0, 7); ctx.fill();
  if (ghost) { ctx.strokeStyle = "rgba(220,240,255,.9)"; ctx.lineWidth = 2; ctx.stroke(); }
  // pattern, clipped to body
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, len / 2, h / 2, 0, 0, 7); ctx.clip();
  ctx.fillStyle = ghost ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.45)";
  const pat = sp.pattern || "striped";
  if (pat === "striped" || pat === "banded" || pat === "chevroned") {
    for (let i = -2; i <= 2; i++) { ctx.save(); ctx.translate(i * len * 0.17, 0); ctx.rotate(pat === "chevroned" ? 0.5 : 0.18); ctx.fillRect(-len * 0.035, -h, len * 0.07, h * 2); ctx.restore(); }
  } else if (pat === "spotted" || pat === "speckled") {
    for (let i = 0; i < 14; i++) { const px = -len * 0.4 + (i % 7) * len * 0.13, py = ((i * 37) % 10 - 5) * h * 0.08; ctx.beginPath(); ctx.arc(px, py, len * 0.035, 0, 7); ctx.fill(); }
  } else if (pat === "ringed") {
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-len * 0.2 + i * len * 0.22, 0, h * 0.3, 0, 7); ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 4; ctx.stroke(); }
  } else if (pat === "marbled") {
    ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 5;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-len / 2, -h * 0.25 + i * h * 0.25); ctx.bezierCurveTo(-len * 0.15, h * 0.3, len * 0.15, -h * 0.3, len / 2, -h * 0.1 + i * h * 0.2); ctx.stroke(); }
  }
  ctx.restore();
  // dorsal fin + eye (ghost eyes glow: it remembers you)
  ctx.fillStyle = sp.accent;
  ctx.beginPath(); ctx.moveTo(-len * 0.1, -h * 0.42); ctx.quadraticCurveTo(len * 0.08, -h * 0.95, len * 0.24, -h * 0.4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = ghost ? "#bfe8ff" : "#10233d";
  ctx.beginPath(); ctx.arc(len * 0.34, -h * 0.1, Math.max(3, len * 0.045), 0, 7); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.14, Math.max(1.4, len * 0.018), 0, 7); ctx.fill();
  ctx.restore();
}

export function drawScene(ctx, W, H, hab, t, daypart, weather) {
  const horizon = H * 0.52;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, hab.sky[0]); sky.addColorStop(1, hab.sky[1]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, horizon + 2);
  // sun / moon by daypart
  const sunX = W * [0.78, 0.55, 0.2, 0.82][daypart], sunY = H * [0.3, 0.14, 0.34, 0.16][daypart];
  ctx.fillStyle = daypart === 3 ? "#f4f6ff" : "#fff3b0";
  ctx.beginPath(); ctx.arc(sunX, sunY, daypart === 3 ? 34 : 46, 0, 7); ctx.fill();
  ctx.globalAlpha = 0.25; ctx.beginPath(); ctx.arc(sunX, sunY, 78, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  if (daypart === 3) { ctx.fillStyle = "#fff"; for (let i = 0; i < 70; i++) { ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t + i)); ctx.fillRect((i * 173) % W, (i * 97) % (horizon * 0.8), 3, 3); } ctx.globalAlpha = 1; }
  // layered hills
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = hab.hill; ctx.globalAlpha = 0.35 + layer * 0.3;
    ctx.beginPath(); ctx.moveTo(0, horizon);
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, horizon - 40 - layer * 26 - Math.sin(x * 0.006 + layer * 2.4) * (34 + layer * 14) - Math.sin(x * 0.021 + layer) * 10);
    ctx.lineTo(W, horizon); ctx.closePath(); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // water
  const water = ctx.createLinearGradient(0, horizon, 0, H);
  water.addColorStop(0, hab.water[0]); water.addColorStop(1, hab.water[1]);
  ctx.fillStyle = water; ctx.fillRect(0, horizon, W, H - horizon);
  ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 2;
  for (let row = 0; row < 7; row++) {
    const y = horizon + 22 + row * ((H - horizon) / 7);
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) { const yy = y + Math.sin(x * 0.02 + t * (1.4 + row * 0.22) + row * 2) * 3.5; x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); }
    ctx.globalAlpha = 0.16 + row * 0.05; ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // sun glitter path
  ctx.fillStyle = "rgba(255,240,180,.5)";
  for (let i = 0; i < 26; i++) { const y = horizon + 12 + i * 12, w = 14 + i * 3.4; ctx.globalAlpha = 0.35 * (1 - i / 30); ctx.fillRect(sunX - w / 2 + Math.sin(t * 2 + i * 1.7) * 12, y, w, 3); }
  ctx.globalAlpha = 1;
  if (weather === 1 || weather === 5) { // rain
    ctx.strokeStyle = "rgba(210,235,255,.55)"; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 90; i++) { const x = ((i * 149 + t * 620) % (W + 60)) - 30, y = (i * 83 + t * 900) % H; ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 20); }
    ctx.stroke();
  }
  if (weather === 4) { ctx.fillStyle = "rgba(240,248,255,.2)"; for (let i = 0; i < 4; i++) ctx.fillRect(0, horizon - 60 + i * 46 + Math.sin(t * 0.4 + i) * 8, W, 30); }
  return horizon;
}

export function drawDockAndAngler(ctx, W, H, horizon, t, rodTip, charging) {
  const dockY = horizon + 96;
  ctx.fillStyle = "#6e4a2f"; ctx.fillRect(0, dockY, 330, 16);
  ctx.fillStyle = "#54371f";
  for (let x = 12; x < 330; x += 52) ctx.fillRect(x, dockY, 7, 16);
  ctx.fillRect(36, dockY + 14, 14, 74); ctx.fillRect(272, dockY + 14, 14, 74);
  // reflection shimmer under dock
  ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(0, dockY + 22, 330, 10);
  const ax = 238, ay = dockY; // angler feet
  const bob = Math.sin(t * 2) * 2;
  ctx.strokeStyle = "#1d2b45"; ctx.lineCap = "round";
  ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(ax, ay - 62 + bob); ctx.lineTo(ax - 14, ay); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax, ay - 62 + bob); ctx.lineTo(ax + 18, ay); ctx.stroke();
  ctx.lineWidth = 17; ctx.strokeStyle = "#e4572e";
  ctx.beginPath(); ctx.moveTo(ax, ay - 118 + bob); ctx.lineTo(ax + 4, ay - 60 + bob); ctx.stroke();
  ctx.fillStyle = "#f2c29b"; ctx.beginPath(); ctx.arc(ax + 6, ay - 136 + bob, 17, 0, 7); ctx.fill();
  ctx.fillStyle = "#f4d35e"; ctx.beginPath(); ctx.ellipse(ax + 6, ay - 148 + bob, 30, 8, -0.08, 0, 7); ctx.fill();
  ctx.fillRect(ax - 8, ay - 166 + bob, 28, 18);
  // arm to rod handle
  const hand = { x: ax + 34, y: ay - 96 + bob };
  ctx.strokeStyle = "#e4572e"; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax + 2, ay - 112 + bob); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  // rod: quadratic bend toward tip, deeper while charging / reeling
  ctx.strokeStyle = "#2b2118"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(ax + 16, ay - 78 + bob);
  ctx.quadraticCurveTo(lerp(hand.x, rodTip.x, 0.45), lerp(hand.y, rodTip.y, 0.45) - 26 - charging * 30, rodTip.x, rodTip.y);
  ctx.stroke();
  return { hand, dockY };
}

export function drawMemoryPips(ctx, x, y, memory, max = 12) {
  for (let i = 0; i < max; i++) {
    ctx.beginPath(); ctx.arc(x + i * 21, y, 8, 0, 7);
    ctx.fillStyle = i < memory ? "#c77dff" : "rgba(255,255,255,.22)"; ctx.fill();
    if (i < memory) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6; ctx.stroke(); }
  }
}
export { clamp, lerp };
