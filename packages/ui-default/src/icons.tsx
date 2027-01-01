import type { IconName } from '@showdeckjs/core';

/** 24×24 stroke icons. Decorative: the control that uses one carries the label. */
const PATHS: Record<IconName, string> = {
  copy: 'M9 9h10v10H9z M5 15V5h10',
  check: 'M5 12l5 5L19 7',
  code: 'M9 8l-4 4 4 4 M15 8l4 4-4 4',
  edit: 'M4 20h4L19 9l-4-4L4 16z',
  reset: 'M4 12a8 8 0 1 0 3-6.2 M4 4v5h5',
  share: 'M12 4v11 M8 8l4-4 4 4 M5 14v6h14v-6',
  sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8 M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  ltr: 'M4 6h12 M4 12h16 M4 18h12 M17 15l3 3-3 3',
  rtl: 'M8 6h12 M4 12h16 M8 18h12 M7 15l-3 3 3 3',
  external: 'M14 4h6v6 M20 4l-9 9 M18 14v6H4V6h6',
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M16 16l4 4',
  close: 'M6 6l12 12 M18 6L6 18',
  menu: 'M4 6h16 M4 12h16 M4 18h16',
  background: 'M4 4h16v16H4z M4 20L20 4 M4 12l8-8 M12 20l8-8',
  viewport: 'M3 5h18v11H3z M8 20h8 M12 16v4',
};

export function Icon({ name, className }: { name: IconName; className?: string | undefined }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
