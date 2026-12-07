import { CEILING_Y, FLOOR_Y } from "./constants";
import type { GapObstacle, JellyfishObstacle, Obstacle } from "./types";

interface Circle {
  x: number;
  y: number;
  r: number;
}

function circleRectOverlap(c: Circle, rx: number, ry: number, rw: number, rh: number): boolean {
  const closestX = Math.max(rx, Math.min(c.x, rx + rw));
  const closestY = Math.max(ry, Math.min(c.y, ry + rh));
  const dx = c.x - closestX;
  const dy = c.y - closestY;
  return dx * dx + dy * dy < c.r * c.r;
}

function circleCircleOverlap(a: Circle, b: Circle): boolean {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.r + b.r;
  return dx * dx + dy * dy < r * r;
}

/** Returns true if the player hitbox collides with the obstacle's solid parts. */
export function checkObstacleCollision(player: Circle, obstacle: Obstacle, jellyY?: number): boolean {
  if (obstacle.kind === "gap") {
    const g = obstacle as GapObstacle;
    const topRectHeight = g.gapY - g.gapHeight / 2 - CEILING_Y;
    const bottomRectY = g.gapY + g.gapHeight / 2;
    const bottomRectHeight = FLOOR_Y - bottomRectY;
    return (
      circleRectOverlap(player, g.x, CEILING_Y, g.width, Math.max(0, topRectHeight)) ||
      circleRectOverlap(player, g.x, bottomRectY, g.width, Math.max(0, bottomRectHeight))
    );
  }
  const j = obstacle as JellyfishObstacle;
  return circleCircleOverlap(player, { x: j.x, y: jellyY ?? j.baseY, r: j.r * 0.75 });
}

export function checkCoinCollect(player: Circle, coin: { x: number; y: number; r: number }): boolean {
  return circleCircleOverlap(player, coin);
}

export function checkFloorCeilingDeath(player: Circle): boolean {
  return player.y + player.r > FLOOR_Y || player.y - player.r < CEILING_Y - 2;
}
