/** Valence's mark: three orbits around a nucleus. Shared by the organisms that show the brand. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="var(--vl-color-brand)" />
      <g fill="none" stroke="var(--vl-color-on-brand)" strokeWidth="1.6">
        <ellipse cx="16" cy="16" rx="10" ry="4" />
        <ellipse cx="16" cy="16" rx="10" ry="4" transform="rotate(60 16 16)" />
        <ellipse cx="16" cy="16" rx="10" ry="4" transform="rotate(120 16 16)" />
      </g>
      <circle cx="16" cy="16" r="2.4" fill="var(--vl-color-accent)" />
    </svg>
  );
}
