import type { Vec3 } from '@splashdown/shared';

export function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}
export function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}
export function scale(a: Vec3, s: number): Vec3 {
  return { x: a.x * s, y: a.y * s, z: a.z * s };
}
export function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
export function length(a: Vec3): number {
  return Math.sqrt(dot(a, a));
}
export function normalize(a: Vec3): Vec3 {
  const len = length(a) || 1;
  return scale(a, 1 / len);
}
export function distance(a: Vec3, b: Vec3): number {
  return length(sub(a, b));
}

/** Closest point on segment [a,b] to point p. */
export function closestPointOnSegment(a: Vec3, b: Vec3, p: Vec3): Vec3 {
  const ab = sub(b, a);
  const lenSq = dot(ab, ab);
  if (lenSq < 1e-8) return a;
  const t = Math.max(0, Math.min(1, dot(sub(p, a), ab) / lenSq));
  return add(a, scale(ab, t));
}

/** Small random unit-vector jitter applied around a direction for pellet spread, server-side RNG. */
export function jitterDirection(dir: Vec3, spread: number): Vec3 {
  const jittered: Vec3 = {
    x: dir.x + (Math.random() - 0.5) * spread,
    y: dir.y + (Math.random() - 0.5) * spread,
    z: dir.z + (Math.random() - 0.5) * spread,
  };
  return normalize(jittered);
}
