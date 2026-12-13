// TIDEHOOK — the lake remembers every fish that escapes.
// Twist: an escape adds Lake Memory. Memory makes fish warier (fake nibbles, a shorter
// hook window, a narrower reel zone) but draws rarer species and multiplies the value of
// the next catch. Catching banks the multiplier and halves Memory. Risk you choose to feed.
import { HABITATS, SPECIES, LURES, RODS, QUESTS, LEGENDARIES, WEATHERS, DAYPARTS, RARITIES, speciesInHabitat, countContent, hash01 } from "./content-432-species-12-habitats-80-lures.js";
import { sfx, setMuted, isMuted } from "./audio-procedural-webaudio.js";
import { burst, ringBurst, updateParticles, drawParticles, trauma, hitStop, floatText, updateFloats, drawFloats, clamp, lerp, easeOutBack } from "./juice-particles-shake-hitstop.js";
import { drawScene, drawDockAndAngler, drawFish, drawMemoryPips, panel, label, roundRect } from "./render-lake-angler-fish-ghosts.js";

const W = 1280, H = 720;
const canvas = document.getElementById("game"), ctx = canvas.getContext("2d", { alpha: false });
const statusEl = document.getElementById("status");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");
let view = { scale: 1, ox: 0, oy: 0 };
function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  view.scale = Math.min(canvas.width / W, canvas.height / H);
  view.ox = (canvas.width - W * view.scale) / 2; view.oy = (canvas.height - H * view.scale) / 2;
}
addEventListener("resize", resize); resize();

// ---------- save ----------
const freshSave = () => ({ coins: 160, rod: 0, lure: 0, habitat: 0, unlocked: 1, memory: 0, journal: {}, questsDone: [], stats: { caught: 0, escapes: 0, perfect: 0, earned: 0, banked: 0 } });
let S = freshSave();
try { const raw = localStorage.getItem("tidehook-save-v1"); if (raw && !shot) S = { ...freshSave(), ...JSON.parse(raw) }; } catch { /* offline/private mode */ }
function save() { if (shot) return; try { localStorage.setItem("tidehook-save-v1", JSON.stringify(S)); } catch { } }

// ---------- state ----------
let state = "aim";           // aim | charge | castfly | wait | bite | reel | result
let panelName = null;        // journal | shop | quests | habitats | help
let paused = false, t = 0, banner = null, buttons = [];
let aimX = 860, charge = 0, chargeDir = 1, bobber = { x: 430, y: 470 }, castAnim = null;
let waitTimer = 0, biteAt = 2, nibbles = [], hooked = null, result = null, resultAt = 0;
let daypart = 0, weather = 0, castCount = 0;
const reel = { marker: 0.5, vel: 0, zone: 0.5, zoneW: 0.24, progress: 0, patience: 1, holding: false, surge: 0, tick: 0 };
const ambient = Array.from({ length: 8 }, (_, i) => ({ x: 420 + i * 105, y: 500 + (i % 4) * 46, dir: i % 2 ? -1 : 1, sp: 26 + i * 5, phase: i * 1.7, species: SPECIES[(i * 53) % SPECIES.length] }));
const memoryMult = () => 1 + S.memory * 0.3;
const rod = () => RODS[S.rod], lure = () => LURES[S.lure], hab = () => HABITATS[S.habitat];
function say(msg) { if (statusEl) statusEl.textContent = msg; }
function showBanner(big, small, color = "#c77dff", dur = 2.6) { banner = { big, small, color, until: t + dur, born: t }; say(`${big}. ${small}`); }

// active quests: 3 rotating, progress tracked against their template
let activeQuests = [0, 13, 26].map((i) => ({ id: QUESTS[i % QUESTS.length].id, prog: 0 }));
function questEvent(kind, data = {}) {
  for (const aq of activeQuests) {
    const q = QUESTS[aq.id]; if (S.questsDone.includes(q.id)) continue;
    let inc = 0;
    if (q.habitat === S.habitat) {
      if (q.template === 0 && kind === "catch") inc = 1;
      if (q.template === 1 && kind === "catch" && data.rarity >= 2) inc = 1;
      if (q.template === 2 && kind === "catch" && data.mult >= 2) inc = 1;
      if (q.template === 3 && kind === "catch" && data.kg > 5) inc = 1;
      if (q.template === 4 && kind === "hook") inc = 1;
      if (q.template === 5 && kind === "catch") inc = data.value || 0;
      if (q.template === 7 && kind === "catch") inc = 1;
      if (q.template === 8 && kind === "catch" && data.rarity >= 3) inc = 1;
      if (q.template === 9 && kind === "catch" && daypart === 3) inc = 1;
      if (q.template === 10 && kind === "catch") inc = 1;
      if (q.template === 11 && kind === "catch" && data.legendary) inc = 1;
    }
    if (q.template === 6 && kind === "catch" && S.memory >= 0 && data.hadMemory >= 2) inc = 1;
    const target = [3, 1, 1, 1, 5, 300, 1, 2, 1, 1, 6, 1][q.template];
    if (inc) {
      aq.prog += inc;
      if (aq.prog >= target) {
        S.questsDone.push(q.id); S.coins += q.reward; sfx.quest(); sfx.coin();
        showBanner("QUEST COMPLETE", `${q.text}  +${q.reward} coins`, "#ffd23f");
        const next = QUESTS.find((x) => !S.questsDone.includes(x.id) && !activeQuests.some((a) => a.id === x.id));
        if (next) { aq.id = next.id; aq.prog = 0; }
        save();
      }
    }
  }
}

// ---------- fish choice: Memory + lure pull rarity up ----------
function pickFish() {
  if (S.memory >= 6 && Math.random() < 0.03 + S.memory * 0.008) return { ...LEGENDARIES[S.habitat], legendary: true };
  const pool = speciesInHabitat(S.habitat);
  const rarePull = S.memory * 0.16 + lure().rareBias * 6 + (weather === 5 ? 0.25 : 0) + (daypart === 3 ? 0.2 : 0);
  let best = pool[0], bestScore = -1;
  for (let i = 0; i < 6; i++) {
    const sp = pool[(Math.random() * pool.length) | 0];
    const score = Math.random() + sp.rarity * 0.14 * rarePull - sp.rarity * 0.1;
    if (score > bestScore) { bestScore = score; best = sp; }
  }
  return { ...best };
}

// ---------- core loop actions ----------
function startCharge() { if (state === "aim" && !panelName && !paused) { state = "charge"; charge = 0; chargeDir = 1; } }
function releaseCast() {
  if (state !== "charge") return;
  const landX = lerp(430, aimX, 0.25 + charge * 0.75);
  castAnim = { fromX: 430, fromY: 380, toX: landX, toY: 452 + charge * 90, p: 0 };
  state = "castfly"; sfx.cast(); castCount++;
  daypart = Math.floor(castCount / 5) % 4;
  if (castCount % 7 === 0) weather = (weather + 1 + ((Math.random() * 3) | 0)) % WEATHERS.length;
}
function bobberLands() {
  bobber = { x: castAnim.toX, y: castAnim.toY }; castAnim = null; state = "wait";
  sfx.splash(); burst(bobber.x, bobber.y, 26, ["#ffffff", "#bfe8ff", "#7bd3f7"], 210, 4);
  trauma.add(0.08);
  const wary = S.memory;
  biteAt = (1.1 + Math.random() * 2.2) / lure().attract + wary * 0.12;
  waitTimer = 0;
  nibbles = [];
  const fakes = Math.min(4, Math.floor(wary / 3) + (Math.random() < 0.4 ? 1 : 0));
  for (let i = 0; i < fakes; i++) nibbles.push(0.5 + Math.random() * Math.max(0.4, biteAt - 0.6));
  say("Cast landed. Watch the bobber — press when the ! appears.");
}
function startBite() {
  state = "bite"; hooked = pickFish();
  reel.hookWindow = Math.max(0.45, 1.05 - S.memory * 0.045);
  waitTimer = 0; sfx.bite(); trauma.add(0.18); hitStop.freeze(0.05);
  burst(bobber.x, bobber.y, 34, ["#ffffff", "#ffd23f", "#bfe8ff"], 300, 5);
  floatText(bobber.x, bobber.y - 74, "!", "#ffd23f", 64);
  say(`Bite! Press now to hook the ${hooked.name}.`);
}
function hookFish(perfect) {
  state = "reel"; sfx.hook(); if (perfect) { S.stats.perfect++; floatText(bobber.x, bobber.y - 90, "PERFECT HOOK!", "#7bf1a8", 34); }
  questEvent("hook");
  reel.marker = 0.5; reel.vel = 0; reel.progress = perfect ? 0.14 : 0.04; reel.patience = 1;
  reel.zoneW = clamp(0.27 - S.memory * 0.011 - hooked.fight * 0.03 + rod().zoneBonus, 0.11, 0.3);
  reel.zone = 0.5; reel.surge = 0; reel.holding = false;
  trauma.add(0.22); burst(bobber.x, bobber.y, 40, ["#ffffff", "#7bd3f7", hooked.color], 340, 5);
  say(`Hooked ${hooked.name}. Hold and release to keep the marker in the green zone.`);
}
function escape(reason) {
  const name = hooked ? hooked.name : "The fish";
  S.memory = Math.min(12, S.memory + 1); S.stats.escapes++;
  state = "aim"; hooked = null;
  sfx.escape(); setTimeout(() => sfx.memory(), 260);
  trauma.add(0.3); hitStop.freeze(0.09);
  ringBurst(bobber.x, bobber.y, 22, "#c77dff");
  burst(bobber.x, bobber.y, 30, ["#c77dff", "#ffffff", "#7bd3f7"], 280, 5, 300, 1);
  showBanner("THE LAKE REMEMBERS", `${name} escaped (${reason}). Memory x${S.memory}: fish grow warier, rarer, and worth x${memoryMult().toFixed(1)}.`);
  save();
}
function landCatch() {
  const sp = hooked, kg = +(sp.minKg + Math.random() * (sp.maxKg - sp.minKg)).toFixed(1);
  const mult = memoryMult(), hadMemory = S.memory;
  const value = Math.round(sp.baseValue * (0.7 + kg / Math.max(4, sp.maxKg)) * mult);
  S.coins += value; S.stats.caught++; S.stats.earned += value; S.stats.banked += S.memory;
  if (!sp.legendary) S.journal[sp.id] = (S.journal[sp.id] || 0) + 1;
  result = { sp, kg, value, mult, hadMemory, isNew: !sp.legendary && S.journal[sp.id] === 1 };
  state = "result"; resultAt = t; hooked = null;
  S.memory = Math.floor(S.memory / 2);
  sfx.catchFanfare(sp.rarity); sfx.splash(true); setTimeout(() => sfx.coin(), 350);
  trauma.add(0.35); hitStop.freeze(0.11);
  burst(560, 420, 70, [sp.color, sp.accent, "#ffd23f", "#ffffff"], 420, 6, 520, 2);
  floatText(560, 300, `+${value} coins`, "#ffd23f", 42);
  questEvent("catch", { rarity: sp.rarity, kg, value, mult, hadMemory, legendary: !!sp.legendary });
  say(`Caught ${sp.name}, ${kg} kg, worth ${value} coins.`);
  save();
}
function pressAction() {
  if (paused || panelName) return;
  if (state === "aim") startCharge();
  else if (state === "bite") hookFish(waitTimer < reel.hookWindow * 0.35);
  else if (state === "reel") reel.holding = true;
  else if (state === "result" && t - resultAt > 0.4) { state = "aim"; result = null; }
  else if (state === "wait") { /* early press: small splash, no punishment */ sfx.nibble(); burst(bobber.x, bobber.y, 8, ["#ffffff"], 120, 3); }
}
function releaseAction() {
  if (state === "charge") releaseCast();
  if (state === "reel") reel.holding = false;
}

// ---------- update (fixed 1/60 slices) ----------
function update(dt) {
  t += dt;
  updateParticles(dt); updateFloats(dt); trauma.decay(dt);
  for (const f of ambient) {
    f.x += f.dir * f.sp * dt; f.y += Math.sin(t * 1.6 + f.phase) * 9 * dt;
    if (f.x > W - 70) f.dir = -1; if (f.x < 380) f.dir = 1;
    if (state === "wait" || state === "bite") { // shadows converge on the bobber
      f.x += clamp(bobber.x - f.x, -1, 1) * 34 * dt;
      f.y += clamp(bobber.y + 58 - f.y, -1, 1) * 22 * dt;
    }
  }
  if (paused || panelName || shot) return;
  if (state === "charge") { charge += chargeDir * dt * 1.15; if (charge > 1) { charge = 1; chargeDir = -1; } if (charge < 0) { charge = 0; chargeDir = 1; } }
  if (state === "castfly" && castAnim) {
    castAnim.p += dt * 1.7;
    if (castAnim.p >= 1) bobberLands();
  }
  if (state === "wait") {
    waitTimer += dt;
    for (let i = nibbles.length - 1; i >= 0; i--) if (waitTimer >= nibbles[i]) {
      nibbles.splice(i, 1); sfx.nibble(); burst(bobber.x, bobber.y, 10, ["#ffffff", "#bfe8ff"], 130, 3);
      floatText(bobber.x, bobber.y - 46, "nibble…", "#bfe8ff", 22);
    }
    if (waitTimer >= biteAt) startBite();
  }
  if (state === "bite") { waitTimer += dt; if (waitTimer > reel.hookWindow) escape("too slow on the hook"); }
  if (state === "reel" && hooked) {
    const fight = hooked.fight;
    reel.zone = 0.5 + Math.sin(t * (1.1 + fight * 0.55)) * 0.3 + Math.sin(t * 2.7 + 1) * 0.07;
    if (Math.random() < dt * 0.24 * fight) { reel.surge = 0.55; sfx.surge(); floatText(bobber.x, bobber.y - 80, "SURGE!", "#ff8fa3", 30); trauma.add(0.16); }
    reel.surge = Math.max(0, reel.surge - dt);
    const pull = reel.holding ? 2.5 * rod().power : -1.9;
    reel.vel += (pull + (reel.surge > 0 ? Math.sin(t * 13) * 3.2 * fight : 0)) * dt;
    reel.vel *= Math.pow(0.12, dt); reel.marker = clamp(reel.marker + reel.vel * dt, 0, 1);
    if (reel.marker <= 0 || reel.marker >= 1) reel.vel *= -0.35;
    const inZone = Math.abs(reel.marker - reel.zone) < reel.zoneW / 2;
    if (inZone) {
      reel.progress += dt * 0.27 * rod().power / (0.7 + fight * 0.45);
      reel.patience = Math.min(1, reel.patience + dt * 0.1);
      reel.tick += dt; if (reel.tick > 0.16) { reel.tick = 0; sfx.reelTick(Math.floor(reel.progress * 10)); }
      if (Math.random() < dt * 9) burst(bobber.x + (Math.random() * 60 - 30), bobber.y, 5, ["#ffffff", "#bfe8ff"], 190, 4);
    } else {
      reel.progress = Math.max(0, reel.progress - dt * 0.035);
      reel.patience -= dt * (0.068 + fight * 0.038);
    }
    bobber.x = clamp(bobber.x + Math.sin(t * 3.1) * 130 * dt * fight, 430, 1160);
    bobber.y = 470 + Math.sin(t * 4.3) * 26;
    if (reel.progress >= 1) landCatch();
    else if (reel.patience <= 0) escape("the line went slack");
  }
}

// ---------- drawing ----------
function button(x, y, w, h, text, action, fill = "rgba(10,30,58,.9)", size = 19) {
  buttons.push({ x, y, w, h, action });
  ctx.fillStyle = fill; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.lineWidth = 2; ctx.stroke();
  label(ctx, text, x + w / 2, y + h / 2 + size * 0.36, size, "#fff", "center");
}
function drawHUD() {
  panel(ctx, 18, 16, 600, 96);
  label(ctx, "TIDEHOOK", 38, 56, 40, "#fff");
  label(ctx, "every escape teaches the lake", 40, 86, 16.5, "#cdb4ff", "left", 700);
  label(ctx, `${hab().name}`, 316, 50, 18, "#ffe9a8", "left", 800);
  label(ctx, `${DAYPARTS[daypart]} · ${WEATHERS[weather]}`, 316, 74, 16, "#dff3ff", "left", 700);
  label(ctx, `coins ${S.coins}`, 602, 84, 21, "#ffd23f", "right");
  // Lake Memory meter — the twist, always on screen
  panel(ctx, 18, 124, 600, 100, "rgba(38,16,74,.9)");
  label(ctx, `LAKE MEMORY x${S.memory}`, 38, 156, 25, "#e0aaff");
  label(ctx, `next catch worth x${memoryMult().toFixed(1)} · fish warier + rarer`, 38, 184, 18, "#fff", "left", 700);
  drawMemoryPips(ctx, 330, 146, S.memory);
  const counts = countContent();
  label(ctx, `${counts.species} species · ${counts.habitats} lakes · ${counts.lures} lures · ${counts.quests} quests`, 38, 212, 17.5, "#dff3ff", "left", 800);
  button(880, 16, 118, 46, "Journal [J]", () => panelName = "journal");
  button(1008, 16, 118, 46, "Tackle [B]", () => panelName = "shop");
  button(1136, 16, 126, 46, "Quests [Q]", () => panelName = "quests");
  button(880, 72, 118, 46, "Lakes [H]", () => panelName = "habitats");
  button(1008, 72, 118, 46, paused ? "Resume" : "Pause [P]", () => paused = !paused);
  button(1136, 72, 126, 46, isMuted() ? "Sound on" : "Mute [M]", () => setMuted(!isMuted()));
}
function drawReelBar() {
  const x = 330, y = 624, w = 760, h = 44;
  panel(ctx, x - 18, y - 52, w + 36, 118);
  label(ctx, `REEL ${hooked.name} (${RARITIES[hooked.rarity]}) — hold/release in the green`, x, y - 18, 21, "#fff");
  ctx.fillStyle = "rgba(255,255,255,.16)"; roundRect(ctx, x, y, w, h, 12); ctx.fill();
  const zx = x + (reel.zone - reel.zoneW / 2) * w;
  ctx.fillStyle = "#3ecf8e"; roundRect(ctx, zx, y + 4, reel.zoneW * w, h - 8, 9); ctx.fill();
  label(ctx, "SWEET SPOT", zx + reel.zoneW * w / 2, y + 30, 16, "#06351f", "center", 900);
  const mx = x + reel.marker * w;
  ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.moveTo(mx, y - 8); ctx.lineTo(mx - 13, y - 26); ctx.lineTo(mx + 13, y - 26); ctx.closePath(); ctx.fill();
  ctx.fillRect(mx - 3, y, 6, h);
  // progress + patience
  ctx.fillStyle = "rgba(255,255,255,.18)"; roundRect(ctx, x, y + 54, w * 0.62, 16, 8); ctx.fill();
  ctx.fillStyle = "#4cc9f0"; roundRect(ctx, x, y + 54, w * 0.62 * clamp(reel.progress, 0, 1), 16, 8); ctx.fill();
  label(ctx, `landed ${Math.round(reel.progress * 100)}%`, x + 8, y + 67, 15, "#06263d");
  ctx.fillStyle = "rgba(255,255,255,.18)"; roundRect(ctx, x + w * 0.66, y + 54, w * 0.34, 16, 8); ctx.fill();
  ctx.fillStyle = reel.patience > 0.35 ? "#ff8fa3" : "#e63946"; roundRect(ctx, x + w * 0.66, y + 54, w * 0.34 * clamp(reel.patience, 0, 1), 16, 8); ctx.fill();
  label(ctx, "fish patience", x + w * 0.66 + 8, y + 67, 15, "#3d0a14");
}
function drawPanels() {
  if (!panelName) return;
  ctx.fillStyle = "rgba(4,10,24,.55)"; ctx.fillRect(0, 0, W, H);
  const x = 190, y = 86, w = 900, h = 548;
  panel(ctx, x, y, w, h, "rgba(8,22,44,.96)");
  button(x + w - 130, y + 18, 112, 42, "Close [Esc]", () => panelName = null);
  const counts = countContent();
  if (panelName === "journal") {
    const found = Object.keys(S.journal).length;
    label(ctx, `Species Journal — ${found} / ${counts.species} species`, x + 34, y + 56, 34);
    label(ctx, `24 genera x 18 epithets = 432 species · 8 patterns x 12 morphs · ${counts.variants.toLocaleString()} variants`, x + 34, y + 88, 19, "#cdb4ff", "left", 700);
    const entries = Object.entries(S.journal).slice(0, 36);
    if (!entries.length) label(ctx, "No fish journaled yet — cast! Escapes still teach the lake.", x + 34, y + 150, 22, "#ffe9a8");
    entries.forEach(([id, n], i) => {
      const sp = SPECIES[+id], cx = x + 34 + (i % 3) * 292, cy = y + 118 + Math.floor(i / 3) * 29;
      drawFish(ctx, cx + 26, cy - 6, 46, sp, 1, 1, t * 3 + i);
      label(ctx, `${sp.name} x${n}`, cx + 56, cy, 14.5, RARITIES[sp.rarity] === "Common" ? "#dff3ff" : "#ffd23f", "left", 700);
    });
    label(ctx, `12 legendaries, one per lake — drawn out at Memory x6+ (Old Emberjaw sleeps in Embermere)`, x + 34, y + h - 24, 17, "#e0aaff", "left", 700);
  }
  if (panelName === "shop") {
    label(ctx, `Tackle Shop — coins ${S.coins}`, x + 34, y + 56, 34);
    label(ctx, `80 lures (10 bodies x 8 finishes) · 24 rods (6 materials x 4 actions)`, x + 34, y + 88, 19, "#cdb4ff", "left", 700);
    label(ctx, `Rod: ${rod().name} — power x${rod().power}`, x + 34, y + 146, 23, "#fff");
    if (S.rod < RODS.length - 1) button(x + 34, y + 164, 520, 50, `Buy ${RODS[S.rod + 1].name} — ${RODS[S.rod + 1].price} coins`, () => buy("rod"), "rgba(20,90,60,.95)", 20);
    else label(ctx, "Best rod owned.", x + 34, y + 196, 21, "#7bf1a8");
    label(ctx, `Lure: ${lure().name} — bites faster, pulls rarer fish`, x + 34, y + 262, 23, "#fff");
    if (S.lure < LURES.length - 1) button(x + 34, y + 280, 520, 50, `Buy ${LURES[S.lure + 1].name} — ${LURES[S.lure + 1].price} coins`, () => buy("lure"), "rgba(20,90,60,.95)", 20);
    else label(ctx, "Best lure owned.", x + 34, y + 312, 21, "#7bf1a8");
    // lure wall: a slice of the 80, drawn
    for (let i = 0; i < 16; i++) {
      const lu = LURES[(S.lure + i) % LURES.length], cx = x + 620 + (i % 4) * 64, cy = y + 150 + Math.floor(i / 4) * 74;
      ctx.fillStyle = ["#f2a83b", "#2ec4b6", "#9b5de5", "#f15bb5", "#ffd23f", "#3ecf8e", "#4361ee", "#e07a3f"][lu.id % 8];
      ctx.beginPath(); ctx.ellipse(cx, cy, 22, 10, 0.6, 0, 7); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx + 16, cy + 12, 8, 0.4, 2.6); ctx.stroke();
    }
    label(ctx, "the lure wall (next 16 of 80)", x + 620, y + 132, 17, "#dff3ff", "left", 700);
    label(ctx, `Caught ${S.stats.caught} · escapes that taught the lake ${S.stats.escapes} · perfect hooks ${S.stats.perfect} · earned ${S.stats.earned} coins`, x + 34, y + h - 30, 19, "#ffe9a8", "left", 700);
  }
  if (panelName === "quests") {
    label(ctx, `Quests — ${S.questsDone.length} / ${counts.quests} done`, x + 34, y + 56, 34);
    label(ctx, "12 quest kinds x 12 lakes = 144 quests", x + 34, y + 88, 19, "#cdb4ff", "left", 700);
    activeQuests.forEach((aq, i) => {
      const q = QUESTS[aq.id], cy = y + 150 + i * 92;
      panel(ctx, x + 34, cy - 38, w - 68, 78, "rgba(255,255,255,.08)");
      label(ctx, q.text, x + 56, cy, 24, "#fff");
      label(ctx, `reward ${q.reward} coins · progress ${Math.floor(aq.prog)}`, x + 56, cy + 30, 18, "#ffd23f", "left", 700);
    });
    label(ctx, `Achievements: ${counts.achievements} (12 metrics x Bronze/Silver/Gold)`, x + 34, y + h - 30, 19, "#e0aaff", "left", 700);
  }
  if (panelName === "habitats") {
    label(ctx, `12 Lakes — coins ${S.coins}`, x + 34, y + 56, 34);
    HABITATS.forEach((hb, i) => {
      const cx = x + 34 + (i % 3) * 292, cy = y + 92 + Math.floor(i / 3) * 106;
      const owned = i < S.unlocked, current = i === S.habitat;
      const grad = ctx.createLinearGradient(cx, cy, cx, cy + 92);
      grad.addColorStop(0, hb.sky[1]); grad.addColorStop(1, hb.water[1]);
      ctx.fillStyle = grad; roundRect(ctx, cx, cy, 272, 92, 14); ctx.fill();
      ctx.strokeStyle = current ? "#ffd23f" : "rgba(255,255,255,.35)"; ctx.lineWidth = current ? 4 : 2; ctx.stroke();
      label(ctx, hb.name, cx + 14, cy + 30, 18.5, "#fff");
      label(ctx, owned ? (current ? "fishing here" : "tap to travel") : `unlock ${hb.unlock} coins`, cx + 14, cy + 58, 17, owned ? "#7bf1a8" : "#ffd23f", "left", 800);
      label(ctx, `legendary: ${LEGENDARIES[i].name}`, cx + 14, cy + 80, 14.5, "#e0aaff", "left", 700);
      buttons.push({ x: cx, y: cy, w: 272, h: 92, action: () => travel(i) });
    });
  }
  if (panelName === "help") {
    label(ctx, "How to fish TIDEHOOK", x + 34, y + 56, 34);
    ["Hold SPACE / press-and-hold to charge, release to cast. Aim with mouse or A/D.",
     "When ! appears, press fast to hook. Fake nibbles multiply as Memory grows.",
     "Reeling: hold to pull the marker right, release to let it drift left.",
     "Keep it in the green sweet spot to land the fish before its patience ends.",
     "ESCAPES ARE PROGRESS: each one raises Lake Memory — warier, rarer, richer fish.",
     "Catching banks the Memory multiplier and halves Memory. Feed the lake, then cash in.",
     "Keys: J journal · B tackle · Q quests · H lakes · P pause · M mute · Esc close."].forEach((line, i) =>
      label(ctx, line, x + 34, y + 120 + i * 44, 22, i === 4 ? "#e0aaff" : "#dff3ff", "left", 700));
  }
}
function buy(kind) {
  const next = kind === "rod" ? RODS[S.rod + 1] : LURES[S.lure + 1];
  if (!next) return;
  if (S.coins < next.price) { sfx.denied(); showBanner("NOT ENOUGH COINS", `${next.name} costs ${next.price}. Feed the lake's Memory, then bank a rich catch.`, "#ff8fa3"); return; }
  S.coins -= next.price; if (kind === "rod") S.rod++; else S.lure++;
  sfx.buy(); burst(640, 360, 40, ["#ffd23f", "#7bf1a8", "#ffffff"], 320, 5, 400, 2); save();
}
function travel(i) {
  if (i < S.unlocked) { S.habitat = i; sfx.click(); showBanner(HABITATS[i].name, `Legendary waters: ${LEGENDARIES[i].name} sleeps here.`, "#7bd3f7"); }
  else if (S.coins >= HABITATS[i].unlock) { S.coins -= HABITATS[i].unlock; S.unlocked = i + 1; S.habitat = i; sfx.buy(); showBanner("NEW LAKE", HABITATS[i].name, "#7bf1a8"); }
  else { sfx.denied(); showBanner("LOCKED LAKE", `${HABITATS[i].name} needs ${HABITATS[i].unlock} coins.`, "#ff8fa3"); return; }
  panelName = null; state = "aim"; save();
}

function draw() {
  buttons = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#0a1830"; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const [shx, shy, shr] = trauma.offset();
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox + shx * view.scale, view.oy + shy * view.scale);
  if (shr) { ctx.translate(W / 2, H / 2); ctx.rotate(shr); ctx.translate(-W / 2, -H / 2); }
  const horizon = drawScene(ctx, W, H, hab(), t, daypart, weather);
  // ambient fish shadows
  for (const f of ambient) drawFish(ctx, f.x, f.y, 74, f.species, f.dir, 0.5, t * 4 + f.phase);
  // remembered ghosts circle the bobber / dock — one per Memory stack (max 8 drawn)
  const ghosts = Math.min(8, S.memory);
  for (let i = 0; i < ghosts; i++) {
    const a = t * 0.55 + (i / Math.max(1, ghosts)) * Math.PI * 2;
    const gx = (state === "aim" ? 700 : bobber.x) + Math.cos(a) * 196, gy = 536 + Math.sin(a) * 52;
    drawFish(ctx, gx, gy, 76, { color: "#bfe8ff", accent: "#c77dff", pattern: "plain" }, Math.cos(a) > 0 ? -1 : 1, 0.62, t * 5 + i, true);
  }
  if (ghosts && state !== "reel" && !panelName) label(ctx, "the remembered ones are watching…", 700, 648, 19, "#e0aaff", "center", 800);
  // aim ring + charge
  const rodTip = { x: 430, y: 372 - (state === "charge" ? charge * 46 : 0) };
  if (state === "aim" || state === "charge") {
    const landX = state === "charge" ? lerp(430, aimX, 0.25 + charge * 0.75) : aimX;
    ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
    ctx.beginPath(); ctx.ellipse(landX, 486, 54, 15, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    if (!panelName) label(ctx, state === "charge" ? "RELEASE TO CAST!" : "hold SPACE / press-and-hold to charge your cast", 700, 690, 24, "#fff", "center", 900);
    if (state === "charge") {
      panel(ctx, 470, 596, 460, 34);
      ctx.fillStyle = charge > 0.85 ? "#e63946" : "#ffd23f";
      roundRect(ctx, 478, 604, 444 * charge, 18, 8); ctx.fill();
      label(ctx, `cast power ${Math.round(charge * 100)}%`, 700, 590, 19, "#fff", "center");
    }
  }
  drawDockAndAngler(ctx, W, H, horizon, t, rodTip, state === "charge" ? charge : state === "reel" ? 0.7 : 0);
  // line + bobber / fish
  let lurePos = null;
  if (state === "castfly" && castAnim) {
    const p = castAnim.p;
    lurePos = { x: lerp(castAnim.fromX, castAnim.toX, p), y: lerp(castAnim.fromY, castAnim.toY, p) - Math.sin(p * Math.PI) * 190 };
  } else if (["wait", "bite", "reel"].includes(state)) lurePos = { x: bobber.x, y: bobber.y + Math.sin(t * 3) * 4 };
  if (lurePos) {
    ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(rodTip.x, rodTip.y);
    ctx.quadraticCurveTo((rodTip.x + lurePos.x) / 2, Math.min(rodTip.y, lurePos.y) - 30, lurePos.x, lurePos.y); ctx.stroke();
    ctx.fillStyle = "#e63946"; ctx.beginPath(); ctx.arc(lurePos.x, lurePos.y, 10, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(lurePos.x, lurePos.y, 10, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.5)";
    for (let i = 0; i < 3; i++) { ctx.globalAlpha = 0.5 - i * 0.14; ctx.beginPath(); ctx.ellipse(lurePos.x, lurePos.y + 6, 22 + i * 17 + Math.sin(t * 2.4 + i) * 4, 6 + i * 4, 0, 0, 7); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  if (state === "reel" && hooked) {
    const leap = Math.max(0, Math.sin(t * 2.2)) ** 3;
    const fx = bobber.x, fy = bobber.y + 34 - leap * 150;
    drawFish(ctx, fx, fy, 120 + hooked.rarity * 26, hooked, Math.sin(t * 3) > 0 ? 1 : -1, 1, t * 9);
    if (leap > 0.55 && Math.random() < 0.5) burst(fx, bobber.y + 10, 6, ["#ffffff", "#bfe8ff"], 240, 4);
    label(ctx, `${hooked.name} · ${RARITIES[hooked.rarity]}`, fx, fy + 78, 24, "#ffd23f", "center", 900);
  }
  drawParticles(ctx); drawFloats(ctx); drawHUD();
  if (state === "reel" && hooked) drawReelBar();
  if (state === "wait") label(ctx, S.memory >= 3 ? "something wary circles the lure…" : "waiting for a bite…", bobber.x, bobber.y - 54, 23, "#fff", "center", 900);
  if (state === "bite") { const s = 1 + Math.sin(t * 22) * 0.12; ctx.save(); ctx.translate(bobber.x, bobber.y - 96); ctx.scale(s, s); label(ctx, "PRESS NOW!", 0, 0, 40, "#ffd23f", "center", 900); ctx.restore(); }
  if (state === "result" && result) {
    const p = clamp((t - resultAt) * 3.2, 0, 1), sc = easeOutBack(p);
    ctx.save(); ctx.translate(700, 360); ctx.scale(sc, sc);
    panel(ctx, -300, -190, 600, 380, "rgba(8,22,44,.95)");
    label(ctx, result.isNew ? "NEW SPECIES!" : "CAUGHT!", 0, -128, 42, result.isNew ? "#7bf1a8" : "#ffd23f", "center", 900);
    drawFish(ctx, 0, -52, 230, result.sp, 1, 1, t * 6);
    label(ctx, result.sp.name, 0, 34, 30, "#fff", "center", 900);
    label(ctx, `${RARITIES[result.sp.rarity]} · ${result.kg} kg · ${result.sp.pattern} ${result.sp.morph}`, 0, 68, 21, "#dff3ff", "center", 700);
    label(ctx, `Memory x${result.hadMemory} banked at x${result.mult.toFixed(1)}  →  +${result.value} coins`, 0, 108, 23, "#e0aaff", "center", 900);
    label(ctx, "press / tap to cast again", 0, 152, 20, "#ffe9a8", "center", 800);
    ctx.restore();
  }
  if (banner && t < banner.until) {
    const p = clamp((t - banner.born) * 4, 0, 1);
    ctx.save(); ctx.translate(792, 262); ctx.scale(easeOutBack(p), easeOutBack(p));
    panel(ctx, -362, -58, 724, 116, "rgba(30,10,60,.92)");
    label(ctx, banner.big, 0, -8, 42, banner.color, "center", 900);
    label(ctx, banner.small, 0, 32, 19.5, "#fff", "center", 700);
    ctx.restore();
  }
  if (paused) { ctx.fillStyle = "rgba(4,10,24,.6)"; ctx.fillRect(0, 0, W, H); label(ctx, "PAUSED — press P to resume", W / 2, H / 2, 44, "#fff", "center", 900); }
  drawPanels();
  button(18, 656, 118, 46, "Help [?]", () => panelName = "help");
}

// ---------- input ----------
function toGame(e) { const r = canvas.getBoundingClientRect(); const dpr = canvas.width / r.width; return { x: ((e.clientX - r.left) * dpr - view.ox) / view.scale, y: ((e.clientY - r.top) * dpr - view.oy) / view.scale }; }
canvas.addEventListener("pointermove", (e) => { const p = toGame(e); if (state === "aim" || state === "charge") aimX = clamp(p.x, 520, 1180); });
canvas.addEventListener("pointerdown", (e) => {
  const p = toGame(e);
  for (const b of [...buttons].reverse()) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { sfx.click(); b.action(); return; }
  pressAction();
});
addEventListener("pointerup", releaseAction);
addEventListener("keydown", (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === " " || k === "enter") { e.preventDefault(); pressAction(); }
  else if (k === "j") panelName = panelName === "journal" ? null : "journal";
  else if (k === "b") panelName = panelName === "shop" ? null : "shop";
  else if (k === "q") panelName = panelName === "quests" ? null : "quests";
  else if (k === "h") panelName = panelName === "habitats" ? null : "habitats";
  else if (k === "?") panelName = "help";
  else if (k === "p") paused = !paused;
  else if (k === "m") setMuted(!isMuted());
  else if (k === "escape") { if (panelName) panelName = null; else paused = !paused; }
  else if (k === "a" || k === "arrowleft") aimX = clamp(aimX - 60, 520, 1180);
  else if (k === "d" || k === "arrowright") aimX = clamp(aimX + 60, 520, 1180);
});
addEventListener("keyup", (e) => { if (e.key === " ") releaseAction(); });

// ---------- screenshot staging (real states, deterministic seed) ----------
if (shot) {
  const seedRand = (() => { let s = 1234567; return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; })();
  Math.random = seedRand;
  S = freshSave(); S.coins = 2480; S.rod = 7; S.lure = 18; S.unlocked = 6;
  for (let i = 0; i < 64; i++) S.journal[(i * 37) % SPECIES.length] = 1 + (i % 4);
  S.stats = { caught: 87, escapes: 31, perfect: 19, earned: 9240, banked: 64 };
  if (shot === "cover" || shot === "reel") {
    S.memory = shot === "cover" ? 9 : 5; S.habitat = shot === "cover" ? 0 : 4; daypart = shot === "cover" ? 2 : 3; weather = 0;
    hooked = shot === "cover" ? { ...LEGENDARIES[0], legendary: true } : { ...(SPECIES.find((s) => s.rarity >= 2 && s.habitat === S.habitat) || SPECIES[40]) };
    state = "reel"; bobber = { x: 820, y: 486 };
    reel.progress = 0.62; reel.patience = 0.78; reel.marker = 0.56; reel.zone = 0.54; reel.zoneW = 0.17;
    showBanner(`THE LAKE REMEMBERS x${S.memory}`, `${S.memory} escapes taught it: warier, rarer fish — this catch pays x${memoryMult().toFixed(1)}`, "#e0aaff", 999);
    t = 2.35; // fish mid-leap
  } else if (shot === "journal") { S.memory = 6; panelName = "journal"; }
  else if (shot === "shop") { S.memory = 4; panelName = "shop"; }
  else if (shot === "habitats") { S.memory = 7; panelName = "habitats"; }
}
window.__tidehook = { get state() { return state; }, get memory() { return S.memory; }, get coins() { return S.coins; }, counts: countContent(), pressAction, releaseAction, get reel() { return { marker: reel.marker, zone: reel.zone, progress: reel.progress, patience: reel.patience }; } };

// ---------- fixed-timestep loop ----------
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (hitStop.left > 0) { hitStop.left -= dt; draw(); return; }
  acc += dt;
  while (acc >= 1 / 60) { update(1 / 60); acc -= 1 / 60; }
  draw();
}
requestAnimationFrame(frame);
say("TIDEHOOK. Hold space to charge your cast. Every fish that escapes teaches the lake.");
