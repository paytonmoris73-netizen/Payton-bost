// Shared type definitions for FISHTANK.

export type GameStateName = "MENU" | "READY" | "PLAYING" | "GAME_OVER" | "PAUSED";

export type Quality = "high" | "low";

export interface Vec2 {
  x: number;
  y: number;
}

export type ObstacleVariant = "coral" | "pipe" | "rock" | "seaweed";

/** A passable gap obstacle (two pillars with a gap the fish must fly through). */
export interface GapObstacle {
  kind: "gap";
  id: number;
  variant: ObstacleVariant;
  x: number; // left edge, world units
  width: number;
  gapY: number; // center of the gap
  gapHeight: number;
  hasUrchins: boolean; // decorative + slightly reduces effective gap, baked into gapHeight already
  passed: boolean;
  coin: { x: number; y: number; collected: boolean; r: number } | null;
}

/** A free-floating hazard (jellyfish) that drifts and bobs. */
export interface JellyfishObstacle {
  kind: "jelly";
  id: number;
  x: number;
  baseY: number;
  phase: number;
  amplitude: number;
  r: number;
  passed: boolean;
}

export type Obstacle = GapObstacle | JellyfishObstacle;

export interface FishDef {
  id: string;
  name: string;
  cost: number; // coins to unlock; 0 = free
  bodyColor: string;
  bodyColor2: string;
  finColor: string;
  bellyColor: string;
  pattern: "stripes" | "spots" | "plain" | "fins" | "fantasy" | "shark" | "neon" | "scales";
  accent: string;
}

export interface SaveData {
  best: number;
  coins: number;
  unlocked: string[];
  selectedFish: string;
  musicOn: boolean;
  sfxOn: boolean;
  quality: Quality;
  totalRuns: number;
}
