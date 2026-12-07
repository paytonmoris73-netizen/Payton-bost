// Tunable gameplay constants. Logical coordinate space is independent of
// actual pixel size: WORLD_W x WORLD_H, scaled to fit the canvas each frame.

export const WORLD_W = 480;
export const WORLD_H = 800;

export const FLOOR_Y = WORLD_H - 36;
export const CEILING_Y = 36;

// --- Player / physics ---
export const FISH_RADIUS = 18;
export const FISH_X = WORLD_W * 0.32;
export const GRAVITY = 1500; // px/s^2, downward
export const FLAP_IMPULSE = -430; // px/s, applied on input-down (discrete tap)
// Extra upward accel applied on top of gravity while held. Must outweigh
// GRAVITY so holding actually ascends (net = GRAVITY + HOLD_ACCEL < 0),
// not just "falls slower" — that was a real bug caught by playtesting.
export const HOLD_ACCEL = -2200;
export const MAX_FALL_SPEED = 620;
export const MAX_RISE_SPEED = 480;
export const ROTATION_MAX_UP = -0.5; // radians
export const ROTATION_MAX_DOWN = 1.1;
export const ROTATION_LERP = 10; // per second

// --- Obstacles ---
export const BASE_GAP_HEIGHT = 230;
export const MIN_GAP_HEIGHT = 168; // never go below: fish radius + max fall/rise margin
export const BASE_PIPE_SPACING = 320; // horizontal distance between obstacle spawns
export const MIN_PIPE_SPACING = 255;
export const BASE_SCROLL_SPEED = 185; // px/s
export const MAX_SCROLL_SPEED = 300;
export const PILLAR_WIDTH = 72;

// Difficulty ramps smoothly over this many points, then holds steady (never unfair).
export const DIFFICULTY_RAMP_SCORE = 40;

// Jellyfish hazards start appearing after this score, with a capped spawn chance.
export const JELLY_START_SCORE = 6;
export const JELLY_MAX_CHANCE = 0.35;

// Sea urchins (visual + small gap reduction) start decorating pillars after this score.
export const URCHIN_START_SCORE = 10;
export const URCHIN_GAP_REDUCTION = 18;

export const COIN_CHANCE = 0.45;
export const COIN_R = 13;

// --- Economy ---
export const COINS_PER_OBSTACLE_MILESTONE = 5; // bonus coin every N obstacles passed
export const SCORE_MILESTONE_COIN_BONUS = 3;

// --- Save keys ---
export const SAVE_KEY = "fishtank:save:v1";
