import {
  CEILING_Y,
  FISH_RADIUS,
  FISH_X,
  FLOOR_Y,
  FLAP_IMPULSE,
  GRAVITY,
  HOLD_ACCEL,
  MAX_FALL_SPEED,
  MAX_RISE_SPEED,
  ROTATION_LERP,
  ROTATION_MAX_DOWN,
  ROTATION_MAX_UP,
} from "./constants";

export class Player {
  x = FISH_X;
  y = 0;
  vy = 0;
  rotation = 0;
  radius = FISH_RADIUS;
  finPhase = 0;
  alive = true;

  reset(startY: number) {
    this.y = startY;
    this.vy = 0;
    this.rotation = 0;
    this.finPhase = 0;
    this.alive = true;
  }

  flap() {
    if (!this.alive) return;
    // A fresh, predictable upward kick every tap (classic arcade feel).
    this.vy = FLAP_IMPULSE;
  }

  /** Advance physics. `holding` = input currently pressed (controlled ascent). */
  update(dt: number, holding: boolean, active: boolean) {
    this.finPhase += dt * (holding ? 9 : 4.5);

    if (!active) return;

    let accel = GRAVITY;
    if (holding && this.alive) accel += HOLD_ACCEL;

    this.vy += accel * dt;
    this.vy = Math.min(MAX_FALL_SPEED, Math.max(-MAX_RISE_SPEED, this.vy));
    this.y += this.vy * dt;

    // The ceiling is a soft wall (keeps the fish in the tank); the floor is
    // lethal and is intentionally NOT clamped here — the game loop checks
    // for floor contact right after this update and triggers death the
    // instant the hitbox would cross it, so the fish never visibly rests
    // on the bottom while still "alive".
    if (this.y - this.radius < CEILING_Y) {
      this.y = CEILING_Y + this.radius;
      if (this.vy < 0) this.vy = 0;
    }

    const targetRotation = this.vy < 0
      ? ROTATION_MAX_UP * Math.min(1, -this.vy / MAX_RISE_SPEED)
      : ROTATION_MAX_DOWN * Math.min(1, this.vy / MAX_FALL_SPEED);
    this.rotation += (targetRotation - this.rotation) * Math.min(1, ROTATION_LERP * dt);
  }

  /** Circle hitbox, slightly smaller than the drawn sprite so collisions feel fair. */
  hitbox() {
    return { x: this.x, y: this.y, r: this.radius * 0.78 };
  }

  hasFallenOffFloor() {
    return this.y - this.radius > FLOOR_Y + 4;
  }
}
