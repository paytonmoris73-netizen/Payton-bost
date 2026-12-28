/** Provisional logo mark: a sun settling behind two flowing hills. Swap the SVG to rebrand. */
export function Logo({ size = 34 }: { size?: number }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="lf-logo-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7a5bd0" />
          <stop offset="1" stopColor="#d9633a" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#lf-logo-bg)" />
      <circle cx="20" cy="17" r="6.5" fill="#fff3d6" />
      <path d="M0 29c6-6 11-6 16-2s10 4 24-3v16H0z" fill="#fff" fillOpacity="0.55" />
      <path d="M0 33c7-4 13-3 19 0s14 3 21-1v8H0z" fill="#fff" fillOpacity="0.9" />
    </svg>
  );
}
