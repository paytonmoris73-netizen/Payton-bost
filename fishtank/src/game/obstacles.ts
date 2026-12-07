import {
  BASE_GAP_HEIGHT,
  BASE_PIPE_SPACING,
  BASE_SCROLL_SPEED,
  CEILING_Y,
  COIN_CHANCE,
  COIN_R,
  DIFFICULTY_RAMP_SCORE,
  FLOOR_Y,
  JELLY_MAX_CHANCE,
  JELLY_START_SCORE,
  MAX_SCROLL_SPEED,
  MIN_GAP_HEIGHT,
  MIN_PIPE_SPACING,
  PILLAR_WIDTH,
  URCHIN_GAP_REDUCTION,
  URCHIN_START_SCORE,
  WORLD_W,
} from "./constants";
import type { GapObstacle, JellyfishObstacle, Obstacle, ObstacleVariant } from "./types";

const VARIANTS: ObstacleVariant[] = ["coral", "pipe", "rock", "seaweed"];

/** Smoothly interpolate a value from `from` to `to` as score goes 0 -> rampScore, then holds. */
function rampValue(score: number, from: number, to: number, rampScore: number): number {
  const t = Math.min(1, Math.max(0, score / rampScore));
  // ease-out so difficulty increases fast early, then levels off — "never unfair".
  const eased = 1 - Math.pow(1 - t, 2);
  return from + (to - from) * eased;
}

export class ObstacleManager {
  obstacles: Obstacle[] = [];
  private nextId = 1;
  private distanceSinceSpawn = 0;
  private nextSpawnAt = 0;
  private rngSeed = 1;

  reset() {
    this.obstacles = [];
    this.nextId = 1;
    this.distanceSinceSpawn = 0;
    this.nextSpawnAt = BASE_PIPE_SPACING * 1.4; // breathing room before first obstacle
  }

  private rand(): number {
    // Deterministic-ish LCG so runs are reproducible for debugging; reseeded per session.
    this.rngSeed = (this.rngSeed * 1103515245 + 12345) & 0x7fffffff;
    return this.rngSeed / 0x7fffffff;
  }

  currentScrollSpeed(score: number): number {
    return rampValue(score, BASE_SCROLL_SPEED, MAX_SCROLL_SPEED, DIFFICULTY_RAMP_SCORE);
  }

  private currentGapHeight(score: number): number {
    return rampValue(score, BASE_GAP_HEIGHT, MIN_GAP_HEIGHT, DIFFICULTY_RAMP_SCORE);
  }

  private currentSpacing(score: number): number {
    return rampValue(score, BASE_PIPE_SPACING, MIN_PIPE_SPACING, DIFFICULTY_RAMP_SCORE);
  }

  update(dt: number, score: number) {
    const speed = this.currentScrollSpeed(score);
    const dx = speed * dt;

    for (const o of this.obstacles) {
      o.x -= dx;
      if (o.kind === "jelly") {
        o.phase += dt * 1.6;
      }
    }

    // Spawn new obstacles as the lead one clears enough space.
    this.distanceSinceSpawn += dx;
    if (this.distanceSinceSpawn >= this.nextSpawnAt) {
      this.distanceSinceSpawn = 0;
      this.nextSpawnAt = this.currentSpacing(score);
      this.spawnGapObstacle(score);

      // Occasionally add a floating jellyfish hazard between gap obstacles,
      // capped so it never stacks with the next pillar unfairly.
      if (score >= JELLY_START_SCORE) {
        const chance = rampValue(score, 0, JELLY_MAX_CHANCE, DIFFICULTY_RAMP_SCORE * 2);
        if (this.rand() < chance) {
          this.spawnJellyfish(score);
        }
      }
    }

    // Drop obstacles that have scrolled fully off-screen (object reuse: splice, not GC churn).
    this.obstacles = this.obstacles.filter((o) => {
      const right = o.kind === "gap" ? o.x + o.width : o.x + o.r;
      return right > -40;
    });
  }

  private spawnGapObstacle(score: number) {
    const gapHeight = this.currentGapHeight(score);
    const margin = 70;
    const minCenter = CEILING_Y + margin + gapHeight / 2;
    const maxCenter = FLOOR_Y - margin - gapHeight / 2;
    const gapY = minCenter + this.rand() * Math.max(1, maxCenter - minCenter);

    const hasUrchins = score >= URCHIN_START_SCORE && this.rand() < 0.4;
    const effectiveGap = hasUrchins ? gapHeight - URCHIN_GAP_REDUCTION : gapHeight;

    const variant = VARIANTS[Math.floor(this.rand() * VARIANTS.length)];

    const spawnCoin = this.rand() < COIN_CHANCE;

    const obstacle: GapObstacle = {
      kind: "gap",
      id: this.nextId++,
      variant,
      x: WORLD_W + 20,
      width: PILLAR_WIDTH,
      gapY,
      gapHeight: effectiveGap,
      hasUrchins,
      passed: false,
      coin: spawnCoin
        ? { x: WORLD_W + 20 + PILLAR_WIDTH / 2, y: gapY, collected: false, r: COIN_R }
        : null,
    };
    this.obstacles.push(obstacle);
  }

  private spawnJellyfish(score: number) {
    const margin = 90;
    const baseY = margin + this.rand() * (FLOOR_Y - CEILING_Y - margin * 2);
    const jelly: JellyfishObstacle = {
      kind: "jelly",
      id: this.nextId++,
      x: WORLD_W + 140 + this.rand() * 80, // offset so it doesn't overlap the pillar gap edge
      baseY,
      phase: this.rand() * Math.PI * 2,
      amplitude: 28 + this.rand() * 20,
      r: 20,
      passed: false,
    };
    void score;
    this.obstacles.push(jelly);
  }

  jellyY(j: JellyfishObstacle): number {
    return j.baseY + Math.sin(j.phase) * j.amplitude;
  }
}
