"use strict";
/* GULP! — core game engine. Canvas 2D, no external assets/libraries. */

/* ---------- STORAGE ---------- */
const SAVE_KEY = "gulp-save-v1";
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) throw 0;
    const s = JSON.parse(raw);
    return Object.assign(defaultSave(), s);
  } catch (e) { return defaultSave(); }
}
function defaultSave() {
  return {
    bestTime: 0, bestEaten: 0, bestLevel: 1,
    totalEaten: 0, totalRuns: 0, totalPlayTime: 0,
    discovered: {}, achievements: {},
    settings: { sound: true, music: true, control: "keys" },
  };
}
let save = loadSave();
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

/* ---------- AUDIO (synthesized, no asset fetches) ---------- */
const Audio_ = (() => {
  let ctx = null;
  function get() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); return ctx; }
  function blip(freq, dur, type, gain) {
    if (!save.settings.sound) return;
    try {
      const c = get();
      const osc = c.createOscillator(); const g = c.createGain();
      osc.type = type || "sine"; osc.frequency.value = freq;
      g.gain.value = gain || 0.08;
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
      osc.connect(g); g.connect(c.destination);
      osc.start(); osc.stop(c.currentTime + dur);
    } catch (e) {}
  }
  return {
    eat: () => blip(520 + Math.random() * 180, 0.14, "triangle", 0.1),
    eatBig: () => blip(300, 0.22, "sawtooth", 0.09),
    levelUp: () => { blip(440, 0.18, "sine", 0.1); setTimeout(() => blip(660, 0.2, "sine", 0.1), 90); setTimeout(() => blip(880, 0.25, "sine", 0.1), 180); },
    ability: () => blip(700, 0.12, "square", 0.06),
    hurt: () => blip(140, 0.3, "sawtooth", 0.12),
    death: () => { blip(200, 0.4, "sawtooth", 0.14); setTimeout(() => blip(120, 0.5, "sawtooth", 0.12), 150); },
    click: () => blip(600, 0.06, "sine", 0.05),
    discover: () => { blip(500, 0.1, "sine", 0.08); setTimeout(() => blip(750, 0.18, "sine", 0.08), 80); },
  };
})();

/* ---------- SPECIES DEFINITIONS ---------- */
// size = relative body radius (world units). Player eats anything with size < player.size*0.85.
const SPECIES = {
  plankton:   { name: "Plankton",        size: 3,  speed: 4,  color: "#bdf2c8", type: "food",     shape: "speck",  points: 2,  rarity: "common", blurb: "Barely a snack, but it's a start. Everyone's first bite." },
  shrimp:     { name: "Shrimp",          size: 6,  speed: 18, color: "#ffb3a7", type: "food",     shape: "shrimp", points: 4,  rarity: "common", blurb: "Twitchy, quick, and slightly offended by being food." },
  crab:       { name: "Small Crab",      size: 8,  speed: 10, color: "#ff8c5a", type: "food",     shape: "crab",   points: 6,  rarity: "common", blurb: "Sidesteps through life. Still gets gulped." },
  minnow:     { name: "Minnow",          size: 9,  speed: 30, color: "#ffe066", type: "food",     shape: "fish",   points: 7,  rarity: "common", blurb: "Fast, golden, and gone in one bite." },
  tropical:   { name: "Tropical Fish",   size: 13, speed: 26, color: "#5ad1e6", type: "food",     shape: "fish",   points: 11, rarity: "common", blurb: "Reef royalty, color-wise. Flavor-wise, still lunch." },
  damsel:     { name: "Damselfish",      size: 16, speed: 32, color: "#8a6bff", type: "food",     shape: "fish",   points: 15, rarity: "common", blurb: "Fiercely territorial about a patch of coral it will not keep." },
  parrot:     { name: "Parrotfish",      size: 22, speed: 20, color: "#2ee6a8", type: "food",     shape: "fish",   points: 20, rarity: "uncommon", blurb: "Chews coral all day. Dreams of being left alone." },
  medium:     { name: "Medium Fish",     size: 28, speed: 24, color: "#f2a65a", type: "dual",     shape: "fish",   points: 26, rarity: "uncommon", blurb: "Big enough to bully small fry, small enough to regret it." },
  grouper:    { name: "Grouper",         size: 40, speed: 18, color: "#9a7b4f", type: "dual",     shape: "fish",   points: 34, rarity: "uncommon", blurb: "A boulder with fins and a grudge." },
  barracuda:  { name: "Barracuda",       size: 46, speed: 48, color: "#c9d6dd", type: "predator", shape: "torpedo",points: 0,  rarity: "rare", detect: 320, chase: 1.35, blurb: "A silver streak with opinions about your survival." },
  moray:      { name: "Moray Eel",       size: 50, speed: 30, color: "#5a6b2e", type: "predator", shape: "eel",    points: 0,  rarity: "rare", detect: 220, chase: 1.1, ambush: true, blurb: "Waits in the rocks. Has excellent patience, terrible manners." },
  reefshark:  { name: "Reef Shark",      size: 60, speed: 40, color: "#8fa3ad", type: "predator", shape: "shark",  points: 0,  rarity: "rare", detect: 380, chase: 1.3, blurb: "The reef's middle management. Always on patrol." },
  hammerhead: { name: "Hammerhead",      size: 72, speed: 38, color: "#7d8f99", type: "predator", shape: "shark",  points: 0,  rarity: "epic", detect: 420, chase: 1.25, blurb: "That head shape is doing a lot of structural work." },
  greatwhite: { name: "Great White",     size: 95, speed: 36, color: "#6b7b85", type: "predator", shape: "shark",  points: 0,  rarity: "legendary", detect: 460, chase: 1.2, blurb: "The ocean's final exam. Good luck." },
};
const RARITY_COLORS = {
  common: "#9db4c0", uncommon: "#2ee6a8", rare: "#4fa8ff", epic: "#b46bff", legendary: "#ffd24a",
};
const ABILITY_COLORS = {
  dash:       ["#5fe3ff", "#1d8fd1"],
  speedboost: ["#ffe066", "#ff9d1f"],
  camo:       ["#b4ffd9", "#2ee6a8"],
  shield:     ["#cfe0ff", "#4fa8ff"],
};
const FOOD_KEYS = Object.keys(SPECIES).filter(k => SPECIES[k].type === "food" || SPECIES[k].type === "dual");
const PREDATOR_KEYS = Object.keys(SPECIES).filter(k => SPECIES[k].type === "predator" || SPECIES[k].type === "dual");

/* Growth milestones: size multiplier & unlock. */
const MILESTONES = [
  { level: 1, name: "Fry",         growth: 0,   scale: 1.0 },
  { level: 2, name: "Juvenile",    growth: 60,  scale: 1.25, unlock: "dash" },
  { level: 3, name: "Adult",       growth: 160, scale: 1.55 },
  { level: 4, name: "Reef Hunter", growth: 320, scale: 1.9,  unlock: "speedboost" },
  { level: 5, name: "Big Fish",    growth: 540, scale: 2.3 },
  { level: 6, name: "Apex Juvenile", growth: 820, scale: 2.8, unlock: "camo" },
  { level: 7, name: "Apex Predator", growth: 1180, scale: 3.4, unlock: "shield" },
  { level: 8, name: "Reef Legend", growth: 1650, scale: 4.2 },
];

const ABILITIES = {
  dash:       { name: "Dash",        icon: "💨", cooldown: 4,  duration: 0.25, key: "1" },
  speedboost: { name: "Speed Burst", icon: "⚡", cooldown: 10, duration: 3,    key: "2" },
  camo:       { name: "Camouflage",  icon: "🫧", cooldown: 14, duration: 5,    key: "3" },
  shield:     { name: "Bubble Shield", icon: "🛡", cooldown: 20, duration: 6,  key: "4" },
};

/* ---------- WORLD ---------- */
const WORLD = { w: 5200, h: 3000 };

/* ---------- CANVAS SETUP ---------- */
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let DPR = Math.min(window.devicePixelRatio || 1, 2);
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * DPR; canvas.height = innerHeight * DPR;
  canvas.style.width = innerWidth + "px"; canvas.style.height = innerHeight + "px";
}
window.addEventListener("resize", resize);
resize();

/* ---------- INPUT ---------- */
const keys = {};
let mouse = { x: innerWidth / 2, y: innerHeight / 2, active: false };
window.addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
  if (["1","2","3","4"," "].includes(e.key)) e.preventDefault();
  if (e.key === " ") tryUseFirstAbility();
  if (["1","2","3","4"].includes(e.key)) tryUseAbilityByKey(e.key);
  if (e.key === "Escape") togglePause();
});
window.addEventListener("keyup", e => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener("mousemove", e => { mouse.x = e.clientX; mouse.y = e.clientY; });
canvas.addEventListener("mousedown", () => { mouse.active = true; });
canvas.addEventListener("mouseup", () => { mouse.active = false; });

/* Mobile joystick */
let joy = { active: false, dx: 0, dy: 0 };
const joyZone = document.getElementById("joystickZone");
const joyKnob = document.getElementById("joystickKnob");
function joyHandle(e) {
  const rect = joyZone.getBoundingClientRect();
  const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
  const t = e.touches ? e.touches[0] : e;
  let dx = t.clientX - cx, dy = t.clientY - cy;
  const max = rect.width / 2;
  const len = Math.hypot(dx, dy);
  if (len > max) { dx = dx / len * max; dy = dy / len * max; }
  joy.dx = dx / max; joy.dy = dy / max; joy.active = true;
  joyKnob.style.left = (33 + dx) + "px"; joyKnob.style.top = (33 + dy) + "px";
}
function joyReset() { joy.active = false; joy.dx = 0; joy.dy = 0; joyKnob.style.left = "33px"; joyKnob.style.top = "33px"; }
joyZone.addEventListener("touchstart", e => { joyHandle(e); e.preventDefault(); }, { passive: false });
joyZone.addEventListener("touchmove", e => { joyHandle(e); e.preventDefault(); }, { passive: false });
joyZone.addEventListener("touchend", e => { joyReset(); e.preventDefault(); }, { passive: false });
document.getElementById("mobileAbilityBtn").addEventListener("click", () => tryUseFirstAbility());

const isTouch = matchMedia("(pointer: coarse)").matches;
if (isTouch) document.getElementById("mobileControls").classList.remove("hidden");

/* ---------- PRNG helpers ---------- */
function rand(a, b) { return a + Math.random() * (b - a); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function dist2(a, b) { const dx = a.x - b.x, dy = a.y - b.y; return dx * dx + dy * dy; }

/* ---------- GAME STATE ---------- */
let state = "menu"; // menu | playing | paused | dead
let player, entities, particles, bubbles, decorations, floatingTexts;
let camera = { x: WORLD.w / 2 - innerWidth / 2, y: WORLD.h / 2 - innerHeight / 2, zoom: 1 };
let runStats = { time: 0, eaten: 0, startedAt: 0 };
let abilityState = {}; // key -> { cooldownLeft, activeLeft }
let discoveryQueue = [];
let currentDiscoveryToast = null;

function makePlayer() {
  return {
    x: WORLD.w / 2, y: WORLD.h / 2, vx: 0, vy: 0, angle: 0,
    baseSize: 11, size: 11, growth: 0, level: 1,
    dashVX: 0, dashVY: 0,
    speedBoostUntil: 0, camoUntil: 0, shieldUntil: 0, shieldHits: 0,
    invulnUntil: 0, flipT: 0, tailPhase: 0,
    alive: true,
  };
}

function worldBounds(size) {
  return { minX: size, minY: size, maxX: WORLD.w - size, maxY: WORLD.h - size };
}

/* ---------- SPAWNING / ECOSYSTEM ---------- */
const MAX_FOOD = 90;
const MAX_PREDATORS = 10;

function weightedFoodKey(playerLevel) {
  // Bias toward creatures near the player's current eating range as level rises.
  const idx = Math.min(FOOD_KEYS.length - 1, Math.floor(playerLevel * 0.9));
  const lo = Math.max(0, idx - 3), hi = Math.min(FOOD_KEYS.length - 1, idx + 1);
  return FOOD_KEYS[Math.floor(rand(lo, hi + 1))];
}

function spawnEntity(key, opts) {
  const def = SPECIES[key];
  const e = {
    key, def,
    x: opts.x, y: opts.y,
    vx: rand(-1, 1), vy: rand(-1, 1),
    angle: rand(0, Math.PI * 2),
    size: def.size * rand(0.9, 1.15),
    speed: def.speed,
    wanderT: rand(0, 100),
    state: "wander",
    target: null,
    alertUntil: 0,
    tailPhase: rand(0, 10),
    personality: pick(["curious", "shy", "social", "fast", "normal"]),
    scatterUntil: 0,
    group: opts.group || null,
  };
  entities.push(e);
  return e;
}

function spawnPointNearPlayer(minR, maxR) {
  const a = rand(0, Math.PI * 2), r = rand(minR, maxR);
  let x = player.x + Math.cos(a) * r, y = player.y + Math.sin(a) * r;
  x = clamp(x, 40, WORLD.w - 40); y = clamp(y, 40, WORLD.h - 40);
  return { x, y };
}

function populateEcosystem() {
  entities = [];
  // initial spread across whole world so it feels alive immediately
  for (let i = 0; i < MAX_FOOD; i++) {
    const key = i < 20 ? "plankton" : weightedFoodKey(1);
    const p = { x: rand(60, WORLD.w - 60), y: rand(60, WORLD.h - 60) };
    spawnEntity(key, p);
  }
  for (let i = 0; i < 5; i++) {
    const key = pick(["barracuda", "moray", "reefshark"]);
    const p = spawnPointNearPlayer(700, 1600);
    spawnEntity(key, p);
  }
}

function maintainEcosystem(dt) {
  const foodCount = entities.filter(e => e.def.type !== "predator").length;
  const predCount = entities.filter(e => e.def.type === "predator" || e.def.type === "dual").length;
  if (foodCount < MAX_FOOD && Math.random() < dt * 2.2) {
    const key = weightedFoodKey(player.level);
    spawnEntity(key, spawnPointNearPlayer(400, 1800));
  }
  if (predCount < MAX_PREDATORS && Math.random() < dt * 0.25) {
    const key = player.level < 3 ? pick(["barracuda", "moray"]) :
      player.level < 6 ? pick(["barracuda", "moray", "reefshark", "hammerhead"]) :
      pick(["reefshark", "hammerhead", "greatwhite"]);
    spawnEntity(key, spawnPointNearPlayer(900, 2000));
  }
  // cull entities far outside the camera + buffer to keep arrays small (object-pool-lite via splice)
  const buffer = 2600;
  for (let i = entities.length - 1; i >= 0; i--) {
    const e = entities[i];
    const dx = Math.abs(e.x - player.x), dy = Math.abs(e.y - player.y);
    if (dx > buffer || dy > buffer) {
      if (Math.random() < 0.02) entities.splice(i, 1); // slow drift-cull, avoids pop-in thrash
    }
  }
}

/* ---------- PARTICLES ---------- */
function spawnEatParticles(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    particles.push({
      x, y, vx: rand(-60, 60), vy: rand(-60, 60), life: rand(0.3, 0.6), maxLife: 0.6, color, size: rand(2, 5),
    });
  }
}
function spawnFloatingText(x, y, text, color) {
  floatingTexts.push({ x, y, text, color, life: 1, vy: -30 });
}

/* ---------- ABILITIES ---------- */
function unlockedAbilities() {
  return MILESTONES.filter(m => m.level <= player.level && m.unlock).map(m => m.unlock);
}
function tryUseAbilityByKey(numKey) {
  const list = unlockedAbilities();
  const ability = list[parseInt(numKey, 10) - 1];
  if (ability) useAbility(ability);
}
function tryUseFirstAbility() {
  const list = unlockedAbilities();
  for (const a of list) { if (useAbility(a)) return; }
}
function useAbility(key) {
  if (state !== "playing") return false;
  const as = abilityState[key] || (abilityState[key] = { cooldownLeft: 0, activeLeft: 0 });
  if (as.cooldownLeft > 0) return false;
  const def = ABILITIES[key];
  as.cooldownLeft = def.cooldown;
  Audio_.ability();
  if (key === "dash") {
    player.dashVX = Math.cos(player.angle) * 620;
    player.dashVY = Math.sin(player.angle) * 620;
    as.activeLeft = def.duration;
  } else if (key === "speedboost") {
    player.speedBoostUntil = runStats.time + def.duration;
  } else if (key === "camo") {
    player.camoUntil = runStats.time + def.duration;
  } else if (key === "shield") {
    player.shieldUntil = runStats.time + def.duration;
    player.shieldHits = 1;
  }
  return true;
}
function updateAbilities(dt) {
  for (const k in abilityState) {
    const as = abilityState[k];
    if (as.cooldownLeft > 0) as.cooldownLeft = Math.max(0, as.cooldownLeft - dt);
    if (as.activeLeft > 0) as.activeLeft = Math.max(0, as.activeLeft - dt);
  }
  if (player.dashVX || player.dashVY) {
    player.dashVX *= 0.9; player.dashVY *= 0.9;
    if (Math.hypot(player.dashVX, player.dashVY) < 5) { player.dashVX = 0; player.dashVY = 0; }
  }
}

/* ---------- GROWTH ---------- */
function currentMilestoneIndex() {
  let idx = 0;
  for (let i = 0; i < MILESTONES.length; i++) if (player.growth >= MILESTONES[i].growth) idx = i;
  return idx;
}
function addGrowth(points) {
  player.growth += points;
  const idx = currentMilestoneIndex();
  const m = MILESTONES[idx];
  if (m.level !== player.level) {
    player.level = m.level;
    player.flipT = 0.4;
    Audio_.levelUp();
    spawnFloatingText(player.x, player.y - 30, `${m.name}!`, "#4fe0e8");
    if (m.unlock) showDiscoveryToast(`New ability: ${ABILITIES[m.unlock].name}`);
  }
  player.baseSize = 11 * m.scale;
}
function nextMilestone() {
  const idx = currentMilestoneIndex();
  return MILESTONES[idx + 1] || null;
}

/* ---------- DISCOVERY ---------- */
function showDiscoveryToast(text) {
  discoveryQueue.push(text);
}
function tickDiscoveryToast(dt) {
  const el = document.getElementById("discoveryToast");
  if (!currentDiscoveryToast && discoveryQueue.length) {
    currentDiscoveryToast = { text: discoveryQueue.shift(), t: 2.6 };
    el.textContent = currentDiscoveryToast.text;
    el.classList.remove("hidden");
  }
  if (currentDiscoveryToast) {
    currentDiscoveryToast.t -= dt;
    if (currentDiscoveryToast.t <= 0) { currentDiscoveryToast = null; el.classList.add("hidden"); }
  }
}
function discoverSpecies(key) {
  if (!save.discovered[key]) {
    save.discovered[key] = true;
    persist();
    showDiscoveryToast(`Discovered: ${SPECIES[key].name}`);
    Audio_.discover();
  }
}

/* ---------- EATING / SURVIVAL RULES ---------- */
const EAT_MARGIN = 0.82;    // entity must be this fraction smaller (or less) than player to be edible
const PREDATOR_MARGIN = 1.08; // predator must be at least this much larger than player to eat it

function canPlayerEat(e) {
  if (e.def.type === "predator") return false;
  return e.size < player.size * EAT_MARGIN;
}
function canEntityEatPlayer(e) {
  if (e.def.type !== "predator" && e.def.type !== "dual") return false;
  return e.size > player.size * PREDATOR_MARGIN;
}
function canEntityEatEntity(a, b) {
  if (a.def.type === "food") return false;
  return b.size < a.size * EAT_MARGIN;
}

/* ---------- UPDATE ---------- */
function updatePlayerMovement(dt) {
  const accel = 620;
  const maxSpeed = (260 + player.level * 14) * (runStats.time < player.speedBoostUntil ? 1.6 : 1);
  const friction = 0.9;
  let ix = 0, iy = 0;
  if (save.settings.control === "mouse" && mouse.active) {
    ix = (mouse.x - innerWidth / 2) / (innerWidth / 2);
    iy = (mouse.y - innerHeight / 2) / (innerHeight / 2);
  } else {
    if (keys["w"] || keys["arrowup"]) iy -= 1;
    if (keys["s"] || keys["arrowdown"]) iy += 1;
    if (keys["a"] || keys["arrowleft"]) ix -= 1;
    if (keys["d"] || keys["arrowright"]) ix += 1;
    if (joy.active) { ix = joy.dx; iy = joy.dy; }
  }
  const len = Math.hypot(ix, iy);
  if (len > 0.08) {
    ix /= Math.max(len, 1); iy /= Math.max(len, 1);
    player.vx += ix * accel * dt; player.vy += iy * accel * dt;
    player.angle = Math.atan2(iy, ix);
    player.tailPhase += dt * 14;
  } else {
    player.tailPhase += dt * 4;
  }
  player.vx *= Math.pow(friction, dt * 60);
  player.vy *= Math.pow(friction, dt * 60);
  const sp = Math.hypot(player.vx, player.vy);
  if (sp > maxSpeed) { player.vx = player.vx / sp * maxSpeed; player.vy = player.vy / sp * maxSpeed; }

  player.x += (player.vx + player.dashVX) * dt;
  player.y += (player.vy + player.dashVY) * dt;
  const b = worldBounds(player.size);
  player.x = clamp(player.x, b.minX, b.maxX);
  player.y = clamp(player.y, b.minY, b.maxY);
  player.size = player.baseSize * (1 + Math.max(0, player.flipT) * 0.15);
  player.flipT = Math.max(0, player.flipT - dt);
}

function entityWander(e, dt) {
  e.wanderT += dt;
  const turn = Math.sin(e.wanderT * (e.personality === "fast" ? 1.4 : 0.6)) * 0.06;
  e.angle += turn + rand(-0.03, 0.03);
  const spMul = e.personality === "fast" ? 1.3 : e.personality === "shy" ? 0.9 : 1;
  const sp = e.speed * spMul * (e.def.type === "predator" ? 0.45 : 0.55);
  e.vx = Math.cos(e.angle) * sp; e.vy = Math.sin(e.angle) * sp;
}

function entityAI(e, dt) {
  const distToPlayer2 = dist2(e, player);
  const camoActive = runStats.time < player.camoUntil;
  const detect = (e.def.detect || 160) * (camoActive ? 0.3 : 1);

  if (e.def.type === "predator" || e.def.type === "dual") {
    const playerEdible = canEntityEatPlayer(e);
    if (playerEdible && distToPlayer2 < detect * detect) {
      e.state = "chase"; e.target = "player";
      e.alertUntil = runStats.time + 2.5;
    } else if (e.state === "chase" && runStats.time > e.alertUntil) {
      e.state = "wander"; e.target = null;
    }
    if (e.state === "chase" && e.target === "player") {
      const dx = player.x - e.x, dy = player.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      e.angle = Math.atan2(dy, dx);
      const sp = e.speed * (e.def.chase || 1.2);
      e.vx = (dx / d) * sp; e.vy = (dy / d) * sp;
      if (d > detect * 1.6) { e.state = "wander"; e.target = null; }
    } else {
      entityWander(e, dt);
    }
  } else {
    // food-type: flee from anything that can eat it (player or bigger entities), otherwise wander/scatter
    let fleeing = false;
    if (canPlayerEat(e) === false || true) {
      // flee if player is close & could eat it
      if (player.size * EAT_MARGIN > e.size && distToPlayer2 < 220 * 220 && runStats.time >= player.camoUntil) {
        const dx = e.x - player.x, dy = e.y - player.y;
        const d = Math.hypot(dx, dy) || 1;
        e.angle = Math.atan2(dy, dx);
        const sp = e.speed * 1.4;
        e.vx = (dx / d) * sp; e.vy = (dy / d) * sp;
        fleeing = true;
      }
    }
    if (!fleeing) entityWander(e, dt);
  }

  e.x += e.vx * dt; e.y += e.vy * dt;
  const b = worldBounds(e.size);
  if (e.x < b.minX || e.x > b.maxX) { e.angle = Math.PI - e.angle; e.x = clamp(e.x, b.minX, b.maxX); }
  if (e.y < b.minY || e.y > b.maxY) { e.angle = -e.angle; e.y = clamp(e.y, b.minY, b.maxY); }
  e.tailPhase += dt * (8 + e.speed * 0.15);
}

function handleEatingCollisions() {
  const er = player.size;
  for (let i = entities.length - 1; i >= 0; i--) {
    const e = entities[i];
    const rr = (er + e.size) * 0.72;
    if (dist2(player, e) < rr * rr) {
      const shieldActive = runStats.time < player.shieldUntil && player.shieldHits > 0;
      if (canEntityEatPlayer(e) && runStats.time >= player.invulnUntil) {
        if (shieldActive) {
          player.shieldHits -= 1; player.invulnUntil = runStats.time + 1.2;
          spawnEatParticles(player.x, player.y, "#9fe8ff", 14);
          spawnFloatingText(player.x, player.y - 20, "Shield absorbed!", "#9fe8ff");
          Audio_.ability();
        } else {
          killPlayer();
          return;
        }
      } else if (canPlayerEat(e)) {
        discoverSpecies(e.key);
        addGrowth(e.def.points);
        runStats.eaten++;
        document.getElementById("eatenCounter").textContent = runStats.eaten;
        spawnEatParticles(e.x, e.y, e.def.color, e.size > 20 ? 16 : 8);
        spawnFloatingText(e.x, e.y, `+${e.def.points}`, "#ffe066");
        (e.size > 25 ? Audio_.eatBig : Audio_.eat)();
        entities.splice(i, 1);
      }
    }
  }
}

function handleEntityVsEntity() {
  // sparse check: predators vs food when overlapping, for ecosystem believability (food chain reactions)
  for (let i = 0; i < entities.length; i++) {
    const a = entities[i];
    if (a.def.type !== "predator" && a.def.type !== "dual") continue;
    for (let j = entities.length - 1; j >= 0; j--) {
      if (i === j) continue;
      const b = entities[j];
      if (b.def.type === "predator") continue;
      if (dist2(a, b) < ((a.size + b.size) * 0.6) ** 2 && canEntityEatEntity(a, b)) {
        entities.splice(j, 1);
        if (j < i) i--;
        break;
      }
    }
  }
}

function killPlayer() {
  if (state !== "playing") return;
  player.alive = false;
  Audio_.death();
  state = "dead";
  endRun();
}

/* ---------- CAMERA ---------- */
function updateCamera(dt) {
  const targetX = clamp(player.x - innerWidth / 2 / camera.zoom, 0, WORLD.w - innerWidth / camera.zoom);
  const targetY = clamp(player.y - innerHeight / 2 / camera.zoom, 0, WORLD.h - innerHeight / camera.zoom);
  camera.x += (targetX - camera.x) * Math.min(1, dt * 5);
  camera.y += (targetY - camera.y) * Math.min(1, dt * 5);
}

/* ---------- MAIN UPDATE LOOP ---------- */
let lastT = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - lastT) / 1000; lastT = now;
  dt = Math.min(dt, 0.05);

  if (state === "playing") {
    runStats.time += dt;
    updatePlayerMovement(dt);
    maintainEcosystem(dt);
    for (const e of entities) entityAI(e, dt);
    handleEatingCollisions();
    if (Math.random() < dt * 4) handleEntityVsEntity();
    updateAbilities(dt);
    updateCamera(dt);
    updateParticles(dt);
    updateBubbles(dt);
    tickDiscoveryToast(dt);
    updateHUD();
  } else if (state === "dead") {
    updateParticles(dt);
    updateBubbles(dt);
  }

  render();
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.92; p.vy *= 0.92;
    if (p.life <= 0) particles.splice(i, 1);
  }
  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const t = floatingTexts[i];
    t.life -= dt * 0.8; t.y += t.vy * dt;
    if (t.life <= 0) floatingTexts.splice(i, 1);
  }
}
function updateBubbles(dt) {
  for (const b of bubbles) {
    b.y -= b.speed * dt; b.x += Math.sin(b.y * 0.02 + b.seed) * 0.4;
    if (b.y < -20) { b.y = WORLD.h + rand(0, 100); b.x = rand(0, WORLD.w); }
  }
}

/* ---------- RENDER ---------- */
function worldToScreen(x, y) { return { x: (x - camera.x) * camera.zoom, y: (y - camera.y) * camera.zoom }; }

function render() {
  ctx.save();
  ctx.scale(DPR, DPR);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  drawBackground();
  if (state === "playing" || state === "paused" || state === "dead") {
    drawDecorations();
    drawBubbles();
    drawEntities();
    if (player.alive) drawPlayer();
    drawParticles();
    drawFloatingTexts();
  }
  ctx.restore();
}

function drawBackground() {
  const g = ctx.createLinearGradient(0, 0, 0, innerHeight);
  const depthT = clamp(camera.y / WORLD.h, 0, 1);
  g.addColorStop(0, lerpColor("#4fe0e8", "#0a3a4a", depthT));
  g.addColorStop(1, lerpColor("#0a3a4a", "#021018", depthT));
  ctx.fillStyle = g; ctx.fillRect(0, 0, innerWidth, innerHeight);

  // sunlight rays
  ctx.save();
  ctx.globalAlpha = 0.14 * (1 - depthT);
  for (let i = 0; i < 6; i++) {
    const rx = (i * 340 - (camera.x * 0.2) % 340);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(rx, 0); ctx.lineTo(rx + 90, 0); ctx.lineTo(rx + 20, innerHeight); ctx.lineTo(rx - 70, innerHeight);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  // distant parallax silhouettes
  ctx.save();
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < 10; i++) {
    const px = (i * 530 - camera.x * 0.35) % (innerWidth + 400) - 200;
    const py = 80 + (i * 97) % (innerHeight - 160) + Math.sin(performance.now() / 1000 + i) * 10;
    ctx.fillStyle = "#06313f";
    drawFishShape(px, py, 10, Math.sin(performance.now() / 900 + i) * 0.3, 0);
  }
  ctx.restore();
}

function lerpColor(c1, c2, t) {
  const a = hexToRgb(c1), b = hexToRgb(c2);
  const r = Math.round(a.r + (b.r - a.r) * t), g = Math.round(a.g + (b.g - a.g) * t), bl = Math.round(a.b + (b.b - a.b) * t);
  return `rgb(${r},${g},${bl})`;
}
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }; }

function drawDecorations() {
  for (const d of decorations) {
    const s = worldToScreen(d.x, d.y);
    if (s.x < -200 || s.x > innerWidth + 200 || s.y < -200 || s.y > innerHeight + 200) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(camera.zoom, camera.zoom);
    if (d.type === "coral") drawCoral(d);
    else if (d.type === "seagrass") drawSeagrass(d);
    else if (d.type === "rock") drawRock(d);
    ctx.restore();
  }
}
function drawCoral(d) {
  ctx.fillStyle = d.color;
  for (let i = 0; i < d.branches; i++) {
    const a = (i / d.branches) * Math.PI - Math.PI / 2 + rand(-0.1, 0.1);
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * d.size * 0.5, -Math.abs(Math.sin(a)) * d.size, d.size * 0.22, d.size * 0.5, a, 0, Math.PI * 2);
    ctx.fill();
  }
}
function drawSeagrass(d) {
  const sway = Math.sin(performance.now() / 700 + d.seed) * 10;
  for (let i = 0; i < d.blades; i++) {
    const bx = (i - d.blades / 2) * 6;
    ctx.strokeStyle = d.color; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.quadraticCurveTo(bx + sway * 0.5, -d.height * 0.6, bx + sway, -d.height);
    ctx.stroke();
  }
}
function drawRock(d) {
  ctx.fillStyle = d.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, d.size, d.size * 0.65, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBubbles() {
  ctx.save();
  for (const b of bubbles) {
    const s = worldToScreen(b.x, b.y);
    if (s.x < -20 || s.x > innerWidth + 20 || s.y < -20 || s.y > innerHeight + 20) continue;
    ctx.globalAlpha = b.alpha;
    ctx.strokeStyle = "#dffcff"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(s.x, s.y, b.r * camera.zoom, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawFishShape(x, y, size, angle, tailPhase, extras) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(angle);
  const tailWag = Math.sin(tailPhase) * 0.35;
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(-size * 0.95, 0); ctx.rotate(tailWag);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(-size * 0.8, -size * 0.5); ctx.lineTo(-size * 0.8, size * 0.5);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
}

function drawEntities() {
  for (const e of entities) {
    const s = worldToScreen(e.x, e.y);
    if (s.x < -80 || s.x > innerWidth + 80 || s.y < -80 || s.y > innerHeight + 80) continue;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.rotate(e.angle);
    drawCreatureBody(e.key, e.size, e.tailPhase, e.state === "chase");
    ctx.restore();
  }
}

function drawCreatureBody(key, size, tailPhase, alert) {
  const def = SPECIES[key];
  const wag = Math.sin(tailPhase) * 0.4;
  ctx.fillStyle = def.color;
  if (def.shape === "speck") {
    ctx.beginPath(); ctx.arc(0, 0, size * 0.6, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (def.shape === "shrimp" || def.shape === "crab") {
    ctx.beginPath(); ctx.ellipse(0, 0, size, size * 0.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = def.color; ctx.lineWidth = size * 0.18;
    for (let i = -1; i <= 1; i += 2) {
      ctx.beginPath(); ctx.moveTo(size * 0.3, i * size * 0.4); ctx.lineTo(size * 0.8, i * size * 0.9); ctx.stroke();
    }
    return;
  }
  // body
  ctx.beginPath();
  ctx.ellipse(0, 0, size, size * (def.shape === "eel" ? 0.3 : def.shape === "torpedo" || def.shape === "shark" ? 0.42 : 0.58), 0, 0, Math.PI * 2);
  ctx.fill();
  // tail
  ctx.save();
  ctx.translate(-size * 0.92, 0); ctx.rotate(wag);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(-size * 0.7, -size * 0.45); ctx.lineTo(-size * 0.7, size * 0.45);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // dorsal fin
  if (def.shape === "shark" || def.shape === "torpedo") {
    ctx.beginPath();
    ctx.moveTo(size * 0.1, 0); ctx.lineTo(size * 0.3, -size * 0.75); ctx.lineTo(size * 0.55, 0);
    ctx.closePath(); ctx.fill();
  }
  // eye
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(size * 0.55, -size * 0.12, size * 0.14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#101010";
  ctx.beginPath(); ctx.arc(size * 0.58, -size * 0.12, size * 0.07, 0, Math.PI * 2); ctx.fill();
  if (alert) {
    ctx.strokeStyle = "rgba(255,80,60,0.6)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, size * 1.3, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawPlayer() {
  const s = worldToScreen(player.x, player.y);
  const camoActive = runStats.time < player.camoUntil;
  const shieldActive = runStats.time < player.shieldUntil;
  ctx.save();
  ctx.globalAlpha = camoActive ? 0.35 : 1;
  ctx.translate(s.x, s.y);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.rotate(player.angle);
  const size = player.size;
  const wag = Math.sin(player.tailPhase) * 0.5;
  // tail
  ctx.save(); ctx.translate(-size * 0.95, 0); ctx.rotate(wag);
  ctx.fillStyle = "#ff8a3d";
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-size * 0.75, -size * 0.5); ctx.lineTo(-size * 0.75, size * 0.5); ctx.closePath(); ctx.fill();
  ctx.restore();
  // fins
  ctx.fillStyle = "#ff8a3d";
  ctx.save(); ctx.rotate(Math.sin(player.tailPhase * 0.8) * 0.3);
  ctx.beginPath(); ctx.moveTo(0, size * 0.3); ctx.lineTo(-size * 0.2, size * 0.95); ctx.lineTo(size * 0.25, size * 0.45); ctx.closePath(); ctx.fill();
  ctx.restore();
  // body (clownfish-inspired: orange with white stripes)
  ctx.fillStyle = "#ff8a3d";
  ctx.beginPath(); ctx.ellipse(0, 0, size, size * 0.62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  for (const sx of [-size * 0.15, size * 0.35]) {
    ctx.beginPath(); ctx.ellipse(sx, 0, size * 0.1, size * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  }
  // big expressive eye
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(size * 0.52, -size * 0.14, size * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#1a1a1a";
  ctx.beginPath(); ctx.arc(size * 0.58, -size * 0.14, size * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(size * 0.61, -size * 0.18, size * 0.04, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  if (shieldActive) {
    ctx.save();
    ctx.globalAlpha = 0.5 + Math.sin(performance.now() / 150) * 0.15;
    ctx.strokeStyle = "#9fe8ff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x, s.y, size * camera.zoom * 1.5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawParticles() {
  for (const p of particles) {
    const s = worldToScreen(p.x, p.y);
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(s.x, s.y, p.size * camera.zoom, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function drawFloatingTexts() {
  for (const t of floatingTexts) {
    const s = worldToScreen(t.x, t.y);
    ctx.globalAlpha = Math.max(0, t.life);
    ctx.fillStyle = t.color;
    ctx.font = "bold 16px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(t.text, s.x, s.y);
  }
  ctx.globalAlpha = 1;
}

/* ---------- DECORATIONS GENERATION ---------- */
function generateDecorations() {
  decorations = [];
  const coralColors = ["#ff6b81", "#ff8a3d", "#ffd166", "#ef476f", "#ff9f80"];
  for (let i = 0; i < 160; i++) {
    decorations.push({ type: "coral", x: rand(0, WORLD.w), y: rand(0, WORLD.h), size: rand(18, 46), branches: Math.floor(rand(4, 8)), color: pick(coralColors) });
  }
  for (let i = 0; i < 220; i++) {
    decorations.push({ type: "seagrass", x: rand(0, WORLD.w), y: rand(0, WORLD.h), height: rand(20, 60), blades: Math.floor(rand(3, 6)), color: "#1f8a5a", seed: rand(0, 10) });
  }
  for (let i = 0; i < 90; i++) {
    decorations.push({ type: "rock", x: rand(0, WORLD.w), y: rand(0, WORLD.h), size: rand(16, 50), color: "#3a4a52" });
  }
}
function generateBubbles() {
  bubbles = [];
  for (let i = 0; i < 70; i++) {
    bubbles.push({ x: rand(0, WORLD.w), y: rand(0, WORLD.h), r: rand(2, 6), speed: rand(10, 40), alpha: rand(0.2, 0.5), seed: rand(0, 10) });
  }
}

/* ---------- HUD ---------- */
function updateHUD() {
  const m = MILESTONES[currentMilestoneIndex()];
  const nm = nextMilestone();
  document.getElementById("levelBadge").textContent = player.level;
  document.getElementById("growthLabel").textContent = m.name;
  const pct = nm ? clamp((player.growth - m.growth) / (nm.growth - m.growth), 0, 1) * 100 : 100;
  document.getElementById("growthBar").style.width = pct + "%";
  document.getElementById("survivalTimer").textContent = fmtTime(runStats.time);
  renderAbilityBar();
}
function fmtTime(t) { const m = Math.floor(t / 60), s = Math.floor(t % 60); return `${m}:${s.toString().padStart(2, "0")}`; }

function renderAbilityBar() {
  const bar = document.getElementById("abilityBar");
  const list = unlockedAbilities();
  bar.innerHTML = "";
  list.forEach((key, i) => {
    const def = ABILITIES[key];
    const as = abilityState[key] || { cooldownLeft: 0 };
    const ready = as.cooldownLeft <= 0;
    const slot = document.createElement("div");
    slot.className = "abilitySlot" + (ready ? " ready" : "");
    const colors = ABILITY_COLORS[key] || ["#2c6fc9", "#184a93"];
    slot.style.setProperty("--ability-color-1", colors[0]);
    slot.style.setProperty("--ability-color-2", colors[1]);
    slot.innerHTML = `<span>${def.icon}</span><span class="keyHint">${i + 1}</span>`;
    if (!ready) {
      const overlay = document.createElement("div");
      overlay.className = "cooldownOverlay";
      overlay.style.height = (as.cooldownLeft / def.cooldown * 100) + "%";
      slot.appendChild(overlay);
    }
    slot.title = def.name;
    slot.addEventListener("click", () => useAbility(key));
    bar.appendChild(slot);
  });
}

/* ---------- RUN LIFECYCLE ---------- */
function startRun() {
  player = makePlayer();
  particles = []; floatingTexts = [];
  abilityState = {};
  runStats = { time: 0, eaten: 0, startedAt: performance.now() };
  camera = { x: player.x - innerWidth / 2, y: player.y - innerHeight / 2, zoom: 1 };
  populateEcosystem();
  document.getElementById("eatenCounter").textContent = "0";
  document.getElementById("menu").classList.add("hidden");
  document.getElementById("resultsScreen").classList.add("hidden");
  document.getElementById("pauseScreen").classList.add("hidden");
  document.getElementById("hud").classList.remove("hidden");
  state = "playing";
}

function endRun() {
  save.totalRuns++;
  save.totalEaten += runStats.eaten;
  save.totalPlayTime += runStats.time;
  const isRecordTime = runStats.time > save.bestTime;
  const isRecordEaten = runStats.eaten > save.bestEaten;
  if (isRecordTime) save.bestTime = runStats.time;
  if (isRecordEaten) save.bestEaten = runStats.eaten;
  if (player.level > save.bestLevel) save.bestLevel = player.level;
  persist();

  document.getElementById("resTime").textContent = fmtTime(runStats.time);
  document.getElementById("resEaten").textContent = runStats.eaten;
  document.getElementById("resGrowth").textContent = MILESTONES[currentMilestoneIndex()].name;
  document.getElementById("resDiscovered").textContent = Object.keys(save.discovered).length;
  document.getElementById("newRecord").classList.toggle("hidden", !(isRecordTime || isRecordEaten));
  document.getElementById("resultsTitle").textContent = "GULP'D!";
  document.getElementById("hud").classList.add("hidden");
  setTimeout(() => document.getElementById("resultsScreen").classList.remove("hidden"), 600);
}

function togglePause() {
  if (state === "playing") { state = "paused"; document.getElementById("pauseScreen").classList.remove("hidden"); }
  else if (state === "paused") { state = "playing"; document.getElementById("pauseScreen").classList.add("hidden"); }
}

/* ---------- MENU BACKGROUND SCENE ---------- */
const menuCanvas = document.getElementById("menuBg");
const menuCtx = menuCanvas.getContext("2d");
let menuFish = [];
function setupMenuScene() {
  menuFish = [];
  const keys = ["tropical", "damsel", "parrot", "minnow"];
  for (let i = 0; i < 10; i++) {
    menuFish.push({ key: pick(keys), x: rand(0, 1), y: rand(0, 1), speed: rand(0.02, 0.06), size: rand(14, 26), phase: rand(0, 10) });
  }
}
function renderMenuScene(now) {
  if (document.getElementById("menu").classList.contains("hidden")) return;
  const w = innerWidth, h = innerHeight;
  menuCanvas.width = w * DPR; menuCanvas.height = h * DPR;
  menuCanvas.style.width = w + "px"; menuCanvas.style.height = h + "px";
  menuCtx.save(); menuCtx.scale(DPR, DPR);
  const g = menuCtx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#4fe0e8"); g.addColorStop(1, "#021018");
  menuCtx.fillStyle = g; menuCtx.fillRect(0, 0, w, h);
  menuCtx.globalAlpha = 0.5;
  for (const f of menuFish) {
    f.x += Math.cos(now / 1000 + f.phase) * f.speed * 0.002;
    f.y += Math.sin(now / 1500 + f.phase) * f.speed * 0.001;
    const px = (f.x * w + now * f.speed * 20) % (w + 100) - 50;
    const py = f.y * h;
    menuCtx.save();
    menuCtx.translate(px, py);
    menuCtx.fillStyle = SPECIES[f.key].color;
    drawFishShape(0, 0, f.size, Math.sin(now / 800 + f.phase) * 0.1, now / 150 + f.phase);
    menuCtx.restore();
  }
  menuCtx.restore();
  requestAnimationFrame(renderMenuScene);
}

/* ---------- UI WIRING ---------- */
document.getElementById("btnPlay").addEventListener("click", () => { Audio_.click(); startRun(); });
document.getElementById("btnResume").addEventListener("click", togglePause);
document.getElementById("btnPause").addEventListener("click", togglePause);
document.getElementById("btnRestart").addEventListener("click", () => { document.getElementById("resultsScreen").classList.add("hidden"); startRun(); });
document.getElementById("btnRestartFromPause").addEventListener("click", () => { document.getElementById("pauseScreen").classList.add("hidden"); startRun(); });
document.getElementById("btnMainMenu").addEventListener("click", goToMenu);
document.getElementById("btnMenuFromPause").addEventListener("click", goToMenu);

function goToMenu() {
  state = "menu";
  document.getElementById("resultsScreen").classList.add("hidden");
  document.getElementById("pauseScreen").classList.add("hidden");
  document.getElementById("hud").classList.add("hidden");
  document.getElementById("menu").classList.remove("hidden");
  document.getElementById("bestTime").textContent = fmtTime(save.bestTime);
  document.getElementById("bestEaten").textContent = save.bestEaten;
  document.getElementById("menuPlayerLevel").textContent = save.bestLevel;
  // Pearls/Gems are flavor currencies derived straight from real lifetime stats —
  // there is no purchase economy wired up behind them.
  document.getElementById("pearlCount").textContent = save.totalEaten.toLocaleString();
  document.getElementById("gemCount").textContent = (Object.keys(save.discovered).length * 10).toLocaleString();
}

let collectionFilter = "all";
function renderCollection() {
  const grid = document.getElementById("collectionList"); grid.innerHTML = "";
  for (const key in SPECIES) {
    const def = SPECIES[key];
    if (collectionFilter !== "all" && def.rarity !== collectionFilter) continue;
    const discovered = !!save.discovered[key];
    const item = document.createElement("div");
    item.className = "collectionItem" + (discovered ? "" : " locked");
    item.style.setProperty("--rarity-color", RARITY_COLORS[def.rarity]);
    item.innerHTML = `<span class="fishIcon">🐟</span><span>${discovered ? def.name : "???"}</span>`;
    item.addEventListener("click", () => showCollectionDetail(key, discovered));
    grid.appendChild(item);
  }
}
function showCollectionDetail(key, discovered) {
  document.querySelectorAll(".collectionItem").forEach(el => el.classList.remove("selected"));
  const def = SPECIES[key];
  const detail = document.getElementById("collectionDetail");
  if (!discovered) {
    detail.innerHTML = `<div class="detailIcon">🔒</div><div class="detailName">Undiscovered</div><div class="detailBlurb">Eat one in a run to unlock its entry.</div>`;
    return;
  }
  detail.innerHTML = `
    <div class="detailIcon">🐟</div>
    <div class="detailName">${def.name}</div>
    <div class="detailRarity" style="background:${RARITY_COLORS[def.rarity]}">${def.rarity}</div>
    <div class="detailBlurb">${def.blurb || ""}</div>
    <div class="detailStats"><span>Size: ${def.size}</span><span>${def.type === "predator" ? "Predator" : "Prey"}</span></div>
  `;
}
document.getElementById("btnCollection").addEventListener("click", () => {
  collectionFilter = "all";
  document.querySelectorAll(".rarityTab").forEach(t => t.classList.toggle("active", t.dataset.rarity === "all"));
  renderCollection();
  document.getElementById("collectionDetail").innerHTML = `<div class="detailPlaceholder">Select a fish to see details</div>`;
  document.getElementById("collectionPanel").classList.remove("hidden");
});
document.querySelectorAll(".rarityTab").forEach(tab => {
  tab.addEventListener("click", () => {
    collectionFilter = tab.dataset.rarity;
    document.querySelectorAll(".rarityTab").forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    renderCollection();
  });
});
document.getElementById("btnStats").addEventListener("click", () => {
  const list = document.getElementById("statsList");
  const rows = [
    ["Best Survival Time", fmtTime(save.bestTime)],
    ["Most Eaten in a Run", save.bestEaten],
    ["Highest Growth Level", MILESTONES.find(m => m.level === save.bestLevel)?.name || "Fry"],
    ["Total Creatures Eaten", save.totalEaten],
    ["Total Runs", save.totalRuns],
    ["Species Discovered", Object.keys(save.discovered).length + " / " + Object.keys(SPECIES).length],
  ];
  list.innerHTML = rows.map(([l, v]) => `<div class="statRow"><span>${l}</span><strong>${v}</strong></div>`).join("");
  document.getElementById("statsPanel").classList.remove("hidden");
});
document.getElementById("btnSettings").addEventListener("click", () => {
  document.getElementById("toggleSound").checked = save.settings.sound;
  document.getElementById("toggleMusic").checked = save.settings.music;
  document.getElementById("controlScheme").value = save.settings.control;
  document.getElementById("settingsPanel").classList.remove("hidden");
});
document.getElementById("toggleSound").addEventListener("change", e => { save.settings.sound = e.target.checked; persist(); });
document.getElementById("toggleMusic").addEventListener("change", e => { save.settings.music = e.target.checked; persist(); });
document.getElementById("controlScheme").addEventListener("change", e => { save.settings.control = e.target.value; persist(); });
document.querySelectorAll(".panelClose").forEach(btn => btn.addEventListener("click", e => {
  e.target.closest(".panel").classList.add("hidden");
}));

/* ---------- INIT ---------- */
generateDecorations();
generateBubbles();
setupMenuScene();
goToMenu();
requestAnimationFrame(renderMenuScene);
requestAnimationFrame(frame);
