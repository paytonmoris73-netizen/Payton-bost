/**
 * Module-level mutable input singleton. Keyboard/mouse state changes many
 * times per frame; routing it through React/zustand would mean a re-render
 * per pixel of mouse movement. Everything that needs raw input (movement,
 * weapon sway, fire button) reads this object directly inside useFrame
 * instead.
 */
export const inputState = {
  forward: false,
  back: false,
  left: false,
  right: false,
  sprint: false,
  jumpPressed: false,
  firePressed: false,
  reloadPressed: false,
  inspectPressed: false,
  mouseDX: 0,
  mouseDY: 0,
  pointerLocked: false,
  /** Last frame's consumed mouse delta, published by FirstPersonRig for read-only consumers (e.g. weapon sway). */
  lastFrameDX: 0,
  lastFrameDY: 0,
};

const keyMap: Record<string, keyof typeof inputState> = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'back',
  ArrowDown: 'back',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  ShiftLeft: 'sprint',
  ShiftRight: 'sprint',
};

export function installInputListeners() {
  const onKeyDown = (e: KeyboardEvent) => {
    const field = keyMap[e.code];
    if (field) (inputState as any)[field] = true;
    if (e.code === 'Space') inputState.jumpPressed = true;
    if (e.code === 'KeyR') inputState.reloadPressed = true;
    if (e.code === 'KeyF') inputState.inspectPressed = true;
  };
  const onKeyUp = (e: KeyboardEvent) => {
    const field = keyMap[e.code];
    if (field) (inputState as any)[field] = false;
    if (e.code === 'Space') inputState.jumpPressed = false;
  };
  const onMouseDown = (e: MouseEvent) => {
    if (e.button === 0) inputState.firePressed = true;
  };
  const onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) inputState.firePressed = false;
  };
  const onMouseMove = (e: MouseEvent) => {
    if (inputState.pointerLocked) {
      inputState.mouseDX += e.movementX;
      inputState.mouseDY += e.movementY;
    }
  };
  const onPointerLockChange = () => {
    inputState.pointerLocked = document.pointerLockElement !== null;
    if (!inputState.pointerLocked) {
      inputState.forward = inputState.back = inputState.left = inputState.right = false;
      inputState.firePressed = false;
    }
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  window.addEventListener('mousemove', onMouseMove);
  document.addEventListener('pointerlockchange', onPointerLockChange);

  return () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mouseup', onMouseUp);
    window.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('pointerlockchange', onPointerLockChange);
  };
}

/**
 * Destructive read of the accumulated mouse delta. Call this exactly once
 * per frame (FirstPersonRig owns this) — it also publishes the values to
 * `lastFrameDX/DY` so other systems (weapon sway) can read them without
 * racing over who gets to consume the accumulator.
 */
export function consumeMouseDelta(): { dx: number; dy: number } {
  const dx = inputState.mouseDX;
  const dy = inputState.mouseDY;
  inputState.mouseDX = 0;
  inputState.mouseDY = 0;
  inputState.lastFrameDX = dx;
  inputState.lastFrameDY = dy;
  return { dx, dy };
}
