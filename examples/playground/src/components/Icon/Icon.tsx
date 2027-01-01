import './Icon.css';

/** 24×24 outline glyphs, drawn with a 1.75 stroke in the current text color. */
export const icons = {
  'arrow-right': 'M5 12h14M13 6l6 6-6 6',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  chart: 'M4 4v16h16M8 16v-5M12 16V8M16 16v-3',
  check: 'M5 12.5 10 17.5 19.5 7',
  home: 'M3 11 12 4l9 7M5 9.5V20h14V9.5M10 20v-6h4v6',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.5',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  mail: 'M3 6h18v12H3zM3.5 6.5 12 13l8.5-6.5',
  menu: 'M4 6h16M4 12h16M4 18h16',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l4.5 4.5',
  settings: 'M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4',
  sparkle:
    'M12 3v4M12 17v4M3 12h4M17 12h4M12 8.5 13.2 10.8 15.5 12 13.2 13.2 12 15.5 10.8 13.2 8.5 12 10.8 10.8z',
  star: 'M12 3.5 14.6 9l6 .8-4.4 4.1 1.1 6L12 17l-5.3 2.9 1.1-6L3.4 9.8l6-.8z',
  user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.5 20c1.4-3.6 4.2-5.5 7.5-5.5s6.1 1.9 7.5 5.5',
  users:
    'M9 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM2.5 20c.9-3.4 3.4-5.5 6.5-5.5s5.6 2.1 6.5 5.5M16 5.2a3.3 3.3 0 0 1 0 6.4M17.5 14.8c2 .8 3.3 2.6 3.9 5.2',
  warning: 'M12 3.5 2.5 20h19zM12 10v4.5M12 17v.5',
  x: 'M6 6l12 12M18 6 6 18',
} as const;

export type IconName = keyof typeof icons;

/** Icons that point somewhere: they flip in right-to-left pages. */
const DIRECTIONAL: ReadonlySet<IconName> = new Set(['arrow-right']);

export interface IconProps {
  name: IconName;
  /** Size in px. */
  size?: number;
  /**
   * What the icon means, for screen readers. Leave it out when text next to the icon already
   * says it: the icon is then hidden from them.
   */
  label?: string;
}

/** A small picture that stands for an idea: the smallest atom. */
export function Icon({ name, size = 20, label }: IconProps) {
  return (
    <svg
      className={`vl-icon${DIRECTIONAL.has(name) ? ' vl-icon--directional' : ''}`}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <path d={icons[name]} />
    </svg>
  );
}
