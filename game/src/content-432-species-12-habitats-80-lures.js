// TIDEHOOK content factory: every counted thing in the title is generated here, for real.
// 24 genera x 18 epithets = 432 species, 10 lure bodies x 8 finishes = 80 lures,
// 12 quest templates x 12 habitats = 144 quests, 12 metrics x 3 tiers = 36 achievements.

export const HABITATS = [
  { name: "Embermere Shallows", sky: ["#ffd9a0", "#ff9e7d"], water: ["#2e8b9a", "#14586e"], hill: "#7a4a63", unlock: 0, depth: 1 },
  { name: "Glassreed Fen", sky: ["#cdeffd", "#8fd0e8"], water: ["#3aa08c", "#17685c"], hill: "#3f7a5e", unlock: 120, depth: 1 },
  { name: "Moonmilk Lagoon", sky: ["#d8dcff", "#9aa7e8"], water: ["#4a6fc4", "#243a7d"], hill: "#4a4a7d", unlock: 300, depth: 2 },
  { name: "Copperfall Rapids", sky: ["#ffe3b3", "#f2a65a"], water: ["#2f9e8f", "#14655e"], hill: "#8a5a3b", unlock: 550, depth: 2 },
  { name: "Violet Deep", sky: ["#e6c8ff", "#8e6fd8"], water: ["#5a4ac4", "#2a1e6e"], hill: "#46306e", unlock: 900, depth: 3 },
  { name: "Saltwhisper Cove", sky: ["#fff3c4", "#a8e0d8"], water: ["#35b5c9", "#17708a"], hill: "#5e8a7a", unlock: 1400, depth: 2 },
  { name: "Obsidian Tarn", sky: ["#b8c4d8", "#5e6e8a"], water: ["#33506e", "#12263d"], hill: "#2c3648", unlock: 2100, depth: 4 },
  { name: "Bloomdrift Delta", sky: ["#ffd8ec", "#f2a8c8"], water: ["#4ab8a8", "#1e7a6e"], hill: "#7a5e7d", unlock: 3000, depth: 2 },
  { name: "Stormglass Reach", sky: ["#c8d8e8", "#7d94b8"], water: ["#3a7ab8", "#1a4470"], hill: "#46586e", unlock: 4300, depth: 3 },
  { name: "Aurora Fjord", sky: ["#c8ffe8", "#6fd8b8"], water: ["#2a8ab8", "#144a7d"], hill: "#2c5e5e", unlock: 6000, depth: 4 },
  { name: "Emberdeep Caldera", sky: ["#ffc8a8", "#e86a4a"], water: ["#8a4a6e", "#3d1e3d"], hill: "#5e2c2c", unlock: 8500, depth: 5 },
  { name: "The Remembering Lake", sky: ["#ffe8f8", "#b88ae8"], water: ["#6a4ac4", "#2c145e"], hill: "#3d2c5e", unlock: 12000, depth: 5 },
];

export const GENERA = ["Tidefin", "Glimmercarp", "Mudwhisker", "Lanternpike", "Velvetgill", "Thornback", "Mistdarter", "Coralminnow", "Emberkoi", "Frostscale", "Duskperch", "Brinehound", "Petalfin", "Ironjaw", "Siltghost", "Auroraling", "Copperbelly", "Nightmoth", "Glass eel", "Rootdancer", "Stormsail", "Honeymouth", "Voidtadpole", "Kingsmelt"];
export const EPITHETS = ["the Patient", "of First Rain", "the Twice-Hooked", "of Quiet Water", "the Lantern-Eyed", "of Old Bait", "the Unfooled", "of Deep Reeds", "the Silver-Tongued", "of Last Light", "the Net-Shy", "of Cold Springs", "the Bold", "of Sunken Bells", "the Quick", "of Warm Mud", "the Remembering", "of Far Shores"];
export const PATTERNS = ["striped", "spotted", "banded", "marbled", "ringed", "speckled", "chevroned", "plain"];
export const MORPHS = ["amber", "teal", "violet", "rose", "gold", "jade", "indigo", "pearl", "copper", "mint", "crimson", "azure"];
const MORPH_HEX = ["#f2a83b", "#2ec4b6", "#9b5de5", "#f15bb5", "#ffd23f", "#3ecf8e", "#4361ee", "#f1faee", "#e07a3f", "#7bf1a8", "#e63946", "#4cc9f0"];
export const RARITIES = ["Common", "Uncommon", "Rare", "Epic", "Mythic"];

// Deterministic hash so the catalog is identical on every load (no Math.random at build time).
export function hash01(n) { let x = Math.imul(n + 1, 2654435761); x ^= x >>> 15; x = Math.imul(x, 2246822519); x ^= x >>> 13; return (x >>> 0) / 4294967296; }

export const SPECIES = [];
for (let g = 0; g < GENERA.length; g++) {
  for (let e = 0; e < EPITHETS.length; e++) {
    const id = g * EPITHETS.length + e;
    const roll = hash01(id + 7);
    const rarity = roll > 0.985 ? 4 : roll > 0.93 ? 3 : roll > 0.78 ? 2 : roll > 0.5 ? 1 : 0;
    SPECIES.push({
      id, name: `${GENERA[g]} ${EPITHETS[e]}`, genus: GENERA[g],
      habitat: (g * 5 + e * 7) % HABITATS.length,
      rarity, pattern: PATTERNS[(g + e * 3) % PATTERNS.length],
      morph: MORPHS[(g * 3 + e) % MORPHS.length], color: MORPH_HEX[(g * 3 + e) % MORPH_HEX.length],
      accent: MORPH_HEX[(g + e * 5 + 4) % MORPH_HEX.length],
      minKg: +(0.2 + rarity * 0.9 + hash01(id + 31) * 2).toFixed(1),
      maxKg: +(2 + rarity * 6 + hash01(id + 57) * 14).toFixed(1),
      baseValue: Math.round(6 + rarity * rarity * 22 + hash01(id + 91) * 30),
      fight: +(0.35 + rarity * 0.28 + hash01(id + 113) * 0.5).toFixed(2),
    });
  }
}

export const LURE_BODIES = ["Wobble Spoon", "Glass Minnow", "Reed Popper", "Moth Spinner", "Copper Jig", "Velvet Worm", "Bell Crank", "Feather Dart", "Moon Bead", "Thorn Frog"];
export const LURE_FINISHES = ["Ember", "Frost", "Gilded", "Ghost", "Bloom", "Storm", "Honey", "Void"];
export const LURES = [];
for (let b = 0; b < LURE_BODIES.length; b++) for (let f = 0; f < LURE_FINISHES.length; f++) {
  const id = b * LURE_FINISHES.length + f;
  LURES.push({ id, name: `${LURE_FINISHES[f]} ${LURE_BODIES[b]}`, tier: Math.floor(id / 8), attract: +(0.8 + id * 0.012).toFixed(3), rareBias: +(id * 0.004).toFixed(3), price: id === 0 ? 0 : Math.round(30 * Math.pow(1.07, id)) });
}

export const ROD_MATERIALS = ["Reed", "Bamboo", "Ashwood", "Carbon", "Titanium", "Starwood"];
export const ROD_ACTIONS = ["Feather", "River", "Deep", "Legend"];
export const RODS = [];
for (let m = 0; m < ROD_MATERIALS.length; m++) for (let a = 0; a < ROD_ACTIONS.length; a++) {
  const id = m * ROD_ACTIONS.length + a;
  RODS.push({ id, name: `${ROD_MATERIALS[m]} ${ROD_ACTIONS[a]} Rod`, power: +(1 + id * 0.09).toFixed(2), zoneBonus: +(id * 0.006).toFixed(3), price: id === 0 ? 0 : Math.round(80 * Math.pow(1.22, id)) });
}

export const WEATHERS = ["Calm Mirror", "Soft Rain", "Crosswind", "Heat Haze", "Mist Veil", "Storm Edge", "Golden Squall", "Still Frost"];
export const DAYPARTS = ["Dawn", "Midday", "Dusk", "Moonrise"];

const QUEST_TEMPLATES = [
  (h) => `Catch 3 fish in ${h}`, (h) => `Land a Rare-or-better fish in ${h}`,
  (h) => `Bank a x2.0 Memory multiplier in ${h}`, (h) => `Catch a fish over 5 kg in ${h}`,
  (h) => `Hook 5 bites without a miss in ${h}`, (h) => `Earn 300 coins in ${h}`,
  (h) => `Let 2 fish escape, then catch one in ${h}`, (h) => `Catch 2 different genera in ${h}`,
  (h) => `Land an Epic-or-better fish in ${h}`, (h) => `Catch a fish at Moonrise in ${h}`,
  (h) => `Catch 6 fish in one visit to ${h}`, (h) => `Meet the legendary of ${h}`,
];
export const QUESTS = [];
for (let t = 0; t < QUEST_TEMPLATES.length; t++) for (let h = 0; h < HABITATS.length; h++) {
  QUESTS.push({ id: t * HABITATS.length + h, template: t, habitat: h, text: QUEST_TEMPLATES[t](HABITATS[h].name), reward: 60 + t * 35 + h * 25 });
}

export const LEGENDARIES = HABITATS.map((h, i) => ({
  id: i, habitat: i,
  name: ["Old Emberjaw", "The Reed Widow", "Moonmilk Mother", "Copperfall King", "Violet Silence", "Saltwhisper Saint", "Obsidian Grandfather", "Bloomdrift Dancer", "Stormglass Herald", "Aurora Leviathan", "Caldera Heart", "The First Rememberer"][i],
  color: MORPH_HEX[(i * 5 + 2) % 12], accent: "#ffffff", rarity: 4, pattern: "ringed", morph: "legendary",
  minKg: 18 + i * 3, maxKg: 40 + i * 6, baseValue: 900 + i * 450, fight: 1.7 + i * 0.12,
}));

const ACH_METRICS = ["fish caught", "coins earned", "escapes that taught the lake", "Rare fish landed", "quests finished", "habitats unlocked", "perfect hooks", "legendaries met", "lures owned", "rods owned", "species journaled", "Memory banked"];
export const ACHIEVEMENTS = [];
for (let m = 0; m < ACH_METRICS.length; m++) for (let tier = 0; tier < 3; tier++) {
  ACHIEVEMENTS.push({ id: m * 3 + tier, metric: ACH_METRICS[m], tier: ["Bronze", "Silver", "Gold"][tier], target: [5, 40, 200][tier] * (m % 3 + 1), text: `${["Bronze", "Silver", "Gold"][tier]}: ${[5, 40, 200][tier] * (m % 3 + 1)} ${ACH_METRICS[m]}` });
}

export function speciesInHabitat(h) { return SPECIES.filter((s) => s.habitat === h); }

// The honest count behind every number in the entry title and README.
export function countContent() {
  return {
    species: SPECIES.length, genera: GENERA.length, epithets: EPITHETS.length,
    habitats: HABITATS.length, lures: LURES.length, rods: RODS.length,
    quests: QUESTS.length, legendaries: LEGENDARIES.length, achievements: ACHIEVEMENTS.length,
    weathers: WEATHERS.length, dayparts: DAYPARTS.length,
    conditions: WEATHERS.length * DAYPARTS.length,
    patterns: PATTERNS.length, morphs: MORPHS.length,
    variants: SPECIES.length * PATTERNS.length * MORPHS.length,
  };
}
