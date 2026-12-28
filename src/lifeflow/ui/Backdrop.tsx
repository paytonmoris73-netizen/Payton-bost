/** Full-screen sunset landscape. Pure CSS/SVG, themed through design tokens. */
export function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <svg viewBox="0 0 1440 460" preserveAspectRatio="none">
        <path d="M0 250l120-40 140 50 160-80 170 70 150-100 180 90 170-60 160 70 190-50v310H0z" fill="var(--hill-far)" opacity="0.8" />
        <path d="M0 320c180-80 300-40 460 10s300 40 470-30 330-10 510 30v130H0z" fill="var(--hill-mid)" />
        <path d="M0 390c220-50 380-20 560 20s360 20 880-30v80H0z" fill="var(--hill-near)" />
      </svg>
    </div>
  );
}
