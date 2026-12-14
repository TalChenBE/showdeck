import type { ReactNode } from 'react';
import { Avatar, type AvatarProps } from '../Avatar/Avatar';
import { Badge, type Tone } from '../Badge/Badge';
import './Persona.css';

export interface PersonaProps {
  name: string;
  /** A second line: an email, a role, "Last seen 2h ago". */
  detail?: ReactNode;
  /** Photo URL, passed to the Avatar. */
  src?: string;
  status?: AvatarProps['status'];
  /** A badge after the name, e.g. "Owner". */
  badge?: string;
  badgeTone?: Tone;
  size?: 'sm' | 'md' | 'lg';
}

/** Avatar + name + detail + Badge: who someone is, in one line. */
export function Persona({
  name,
  detail,
  src,
  status,
  badge,
  badgeTone = 'brand',
  size = 'md',
}: PersonaProps) {
  return (
    <div className={`vl-persona vl-persona--${size}`}>
      <Avatar
        decorative
        name={name}
        size={size}
        {...(src ? { src } : {})}
        {...(status ? { status } : {})}
      />
      <div className="vl-persona__text">
        <span className="vl-persona__name">
          {name}
          {badge && <Badge tone={badgeTone}>{badge}</Badge>}
        </span>
        {detail && <span className="vl-persona__detail">{detail}</span>}
      </div>
    </div>
  );
}
