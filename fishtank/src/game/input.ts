// Unified input: pointer (mouse/touch via Pointer Events) + Spacebar.
// Debounced so a held key/pointer doesn't fire repeat "down" events, and
// multi-touch doesn't double-trigger.

export class InputManager {
  private _isDown = false;
  private downHandlers: Array<() => void> = [];
  private upHandlers: Array<() => void> = [];
  private activePointerId: number | null = null;
  private spaceHeld = false;

  constructor(target: HTMLElement) {
    target.addEventListener("pointerdown", this.onPointerDown, { passive: false });
    window.addEventListener("pointerup", this.onPointerUp, { passive: false });
    window.addEventListener("pointercancel", this.onPointerUp, { passive: false });
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    // Prevent the page from scrolling/zooming on mobile while playing.
    target.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });
    target.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  get isDown() {
    return this._isDown;
  }

  onDown(fn: () => void) {
    this.downHandlers.push(fn);
  }

  onUp(fn: () => void) {
    this.upHandlers.push(fn);
  }

  /** Call when the game loses focus/visibility so held input doesn't get "stuck". */
  releaseAll() {
    if (this._isDown) {
      this._isDown = false;
      this.activePointerId = null;
      this.spaceHeld = false;
      this.upHandlers.forEach((fn) => fn());
    }
  }

  private onPointerDown = (e: PointerEvent) => {
    e.preventDefault();
    if (this.activePointerId !== null) return; // ignore extra touches
    this.activePointerId = e.pointerId;
    this.triggerDown();
  };

  private onPointerUp = (e: PointerEvent) => {
    if (e.pointerId !== this.activePointerId) return;
    this.activePointerId = null;
    this.triggerUp();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.code !== "Space" && e.key !== " ") return;
    e.preventDefault();
    if (this.spaceHeld) return; // ignore OS key-repeat
    this.spaceHeld = true;
    this.triggerDown();
  };

  private onKeyUp = (e: KeyboardEvent) => {
    if (e.code !== "Space" && e.key !== " ") return;
    this.spaceHeld = false;
    this.triggerUp();
  };

  private triggerDown() {
    if (this._isDown) return;
    this._isDown = true;
    this.downHandlers.forEach((fn) => fn());
  }

  private triggerUp() {
    // Only release once every input source is up.
    if (this.activePointerId !== null || this.spaceHeld) return;
    if (!this._isDown) return;
    this._isDown = false;
    this.upHandlers.forEach((fn) => fn());
  }
}
