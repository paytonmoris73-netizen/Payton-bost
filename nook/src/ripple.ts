// Tap Bubble: one delegated pointerdown listener for the whole app instead of
// wrapping every button in a component — keeps the bundle light and the glass
// ripple consistent everywhere `.press` already marks as interactive.
const RIPPLE_SELECTOR = ".btn, .icon-btn, .chip, .nav-item, [data-ripple]";
const MAX_LIVE_DOTS = 6;

export function mountRipple(): () => void {
  let live = 0;

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if (document.documentElement.classList.contains("reduce-motion")) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    if (live >= MAX_LIVE_DOTS) return;

    const target = (e.target as Element | null)?.closest<HTMLElement>(RIPPLE_SELECTOR);
    if (!target || target.hasAttribute("disabled")) return;

    const rect = target.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.6;
    const dot = document.createElement("span");
    dot.className = "ripple-dot";
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    dot.style.left = `${e.clientX - rect.left}px`;
    dot.style.top = `${e.clientY - rect.top}px`;

    const prevPosition = target.style.position;
    if (!prevPosition) target.style.position = "relative";
    target.appendChild(dot);
    live++;

    const cleanup = () => {
      dot.remove();
      live = Math.max(0, live - 1);
    };
    dot.addEventListener("animationend", cleanup, { once: true });
    setTimeout(cleanup, 700);
  };

  document.addEventListener("pointerdown", onPointerDown, { passive: true });
  return () => document.removeEventListener("pointerdown", onPointerDown);
}
