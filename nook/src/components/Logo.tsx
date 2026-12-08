export function Mark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <rect width="64" height="64" rx="18" className="fill-accent" />
      <path d="M14 20c0-2.2 1.8-4 4-4h10a6 6 0 0 1 6 6v24a1 1 0 0 1-1.6.8c-1.9-1.5-4.3-2.3-7-2.3H18c-2.2 0-4-1.8-4-4V20z" fill="rgb(var(--on-accent))" />
      <path d="M50 20c0-2.2-1.8-4-4-4H36a6 6 0 0 0-6 6v24a1 1 0 0 0 1.6.8c1.9-1.5 4.3-2.3 7-2.3h8c2.2 0 4-1.8 4-4V20z" fill="rgb(var(--on-accent))" fillOpacity={0.92} />
      <circle cx="32" cy="14" r="3" fill="rgb(var(--on-accent))" />
    </svg>
  );
}

export function Logo({ size = 32, withWordmark = true }: { size?: number; withWordmark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Mark size={size} />
      {withWordmark && <span className="font-display text-xl font-bold tracking-tight text-ink">Nook</span>}
    </span>
  );
}
