import './Avatar.css';

export interface AvatarProps {
  /** The person's name: the initials and the alt text come from it. */
  name: string;
  /** Photo URL. Without one, the initials show on a color picked from the name. */
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** A presence dot. */
  status?: 'online' | 'away' | 'offline';
  /** Hides the picture from screen readers, for when the name is already written next to it. */
  decorative?: boolean;
}

const HUES = ['indigo', 'rose', 'sky', 'green', 'amber'] as const;

/** "Ada Lovelace" → "AL". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}

/** The same name always gets the same color. */
function hueOf(name: string): (typeof HUES)[number] {
  let sum = 0;
  for (const ch of name) sum += ch.charCodeAt(0);
  return HUES[sum % HUES.length] ?? 'indigo';
}

/** A person, as a photo or initials. */
export function Avatar({ name, src, size = 'md', status, decorative = false }: AvatarProps) {
  return (
    <span className={`vl-avatar vl-avatar--${size} vl-avatar--${hueOf(name)}`}>
      {src ? (
        <img className="vl-avatar__img" src={src} alt={decorative ? '' : name} />
      ) : (
        <span
          className="vl-avatar__initials"
          {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': name })}
        >
          {initials(name)}
        </span>
      )}
      {status && (
        <span
          className={`vl-avatar__status vl-avatar__status--${status}`}
          role="img"
          aria-label={status}
        />
      )}
    </span>
  );
}
