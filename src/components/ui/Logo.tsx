interface LogoProps {
  size?: number;
  showText?: boolean;
}

export function Logo({ size = 32, showText = true }: LogoProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
      <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
        {/* Outer shield shape */}
        <path
          d="M20 3L5 10v10c0 11 6.5 17.5 15 20 8.5-2.5 15-9 15-20V10L20 3z"
          fill="url(#shield-gradient)"
          stroke="url(#shield-stroke)"
          strokeWidth="1.5"
        />
        {/* Inner signal/pulse mark */}
        <path
          d="M14 20h3l2-5 2 10 2-7 2 4h3"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
        {/* Top accent */}
        <circle cx="20" cy="12" r="2" fill="rgba(255,255,255,0.9)" />
        <defs>
          <linearGradient id="shield-gradient" x1="5" y1="3" x2="35" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4a7cff" />
            <stop offset="100%" stopColor="#2a4ccc" />
          </linearGradient>
          <linearGradient id="shield-stroke" x1="5" y1="3" x2="35" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="rgba(255,255,255,0.3)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.05)" />
          </linearGradient>
        </defs>
      </svg>
      {showText && (
        <span style={{
          fontSize: size * 0.55,
          fontWeight: 700,
          letterSpacing: '-0.03em',
          color: 'var(--color-text)',
          lineHeight: 1,
        }}>
          Lead<span style={{ color: 'var(--color-primary)' }}>Guard</span>
        </span>
      )}
    </div>
  );
}
