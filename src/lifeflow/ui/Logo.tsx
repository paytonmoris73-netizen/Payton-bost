/** NovaLife mark: a white four-point spark on a blue tile. Swap the SVG to rebrand. */
export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="lf-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4aa3ff" />
          <stop offset="1" stopColor="#2d5fe0" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#lf-logo-bg)" />
      <path d="M20 8l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#fff" />
      <circle cx="30" cy="10" r="2" fill="#fff" />
    </svg>
  );
}
