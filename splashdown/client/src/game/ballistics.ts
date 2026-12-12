import * as THREE from 'three';

export interface HittableTarget {
  id: string;
  position: THREE.Vector3;
  radius: number;
}

export interface ShotResolution {
  hitPoint: THREE.Vector3;
  hitNormal: THREE.Vector3;
  targetId: string | null;
  distanceTraveled: number;
}

const GROUND_Y = 0;
const ARENA_HALF = 28;

/**
 * Deterministic kinematic simulation for a single water shot. Advances the
 * projectile step by step (so VFX trails can sample true in-flight
 * positions) and resolves the first thing it hits: a player capsule, the
 * ground, an arena wall, or simply running out of range.
 */
export class WaterShot {
  readonly origin: THREE.Vector3;
  readonly velocity: THREE.Vector3;
  readonly gravity: number;
  readonly maxDistance: number;
  position: THREE.Vector3;
  traveled = 0;
  alive = true;
  age = 0;

  constructor(origin: THREE.Vector3, direction: THREE.Vector3, speed: number, gravity: number, maxDistance: number) {
    this.origin = origin.clone();
    this.position = origin.clone();
    this.velocity = direction.clone().normalize().multiplyScalar(speed);
    this.gravity = gravity;
    this.maxDistance = maxDistance;
  }

  /** Advance the shot and return a resolution if it just hit something, else null. */
  step(delta: number, targets: HittableTarget[]): ShotResolution | null {
    if (!this.alive) return null;
    const prev = this.position.clone();

    this.velocity.y -= this.gravity * delta;
    this.position.addScaledVector(this.velocity, delta);
    this.age += delta;
    this.traveled += prev.distanceTo(this.position);

    for (const target of targets) {
      const closest = closestPointOnSegment(prev, this.position, target.position);
      if (closest.distanceTo(target.position) <= target.radius) {
        this.alive = false;
        const normal = this.position.clone().sub(target.position).normalize();
        return { hitPoint: closest, hitNormal: normal.lengthSq() > 0 ? normal : new THREE.Vector3(0, 1, 0), targetId: target.id, distanceTraveled: this.traveled };
      }
    }

    if (this.position.y <= GROUND_Y) {
      const t = (prev.y - GROUND_Y) / Math.max(1e-5, prev.y - this.position.y);
      const hitPoint = prev.clone().lerp(this.position, THREE.MathUtils.clamp(t, 0, 1));
      hitPoint.y = GROUND_Y;
      this.alive = false;
      return { hitPoint, hitNormal: new THREE.Vector3(0, 1, 0), targetId: null, distanceTraveled: this.traveled };
    }

    const wall = resolveArenaWall(prev, this.position);
    if (wall) {
      this.alive = false;
      return { ...wall, targetId: null, distanceTraveled: this.traveled };
    }

    if (this.traveled >= this.maxDistance) {
      this.alive = false;
      return { hitPoint: this.position.clone(), hitNormal: this.velocity.clone().normalize().negate(), targetId: null, distanceTraveled: this.traveled };
    }

    return null;
  }
}

function closestPointOnSegment(a: THREE.Vector3, b: THREE.Vector3, p: THREE.Vector3): THREE.Vector3 {
  const ab = b.clone().sub(a);
  const lenSq = ab.lengthSq();
  if (lenSq < 1e-8) return a.clone();
  const t = THREE.MathUtils.clamp(p.clone().sub(a).dot(ab) / lenSq, 0, 1);
  return a.clone().addScaledVector(ab, t);
}

function resolveArenaWall(prev: THREE.Vector3, next: THREE.Vector3): { hitPoint: THREE.Vector3; hitNormal: THREE.Vector3 } | null {
  const axes: Array<['x' | 'z', number]> = [
    ['x', ARENA_HALF],
    ['x', -ARENA_HALF],
    ['z', ARENA_HALF],
    ['z', -ARENA_HALF],
  ];
  for (const [axis, bound] of axes) {
    const prevVal = prev[axis];
    const nextVal = next[axis];
    const crossed = bound > 0 ? nextVal >= bound && prevVal < bound : nextVal <= bound && prevVal > bound;
    if (crossed) {
      const t = (bound - prevVal) / (nextVal - prevVal || 1e-6);
      const hitPoint = prev.clone().lerp(next, THREE.MathUtils.clamp(t, 0, 1));
      const normal = new THREE.Vector3(axis === 'x' ? Math.sign(bound) : 0, 0, axis === 'z' ? Math.sign(bound) : 0).negate();
      return { hitPoint, hitNormal: normal };
    }
  }
  return null;
}
