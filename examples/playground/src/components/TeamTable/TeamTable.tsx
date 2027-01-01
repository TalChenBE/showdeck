import { useState } from 'react';
import { Badge, type Tone } from '../Badge/Badge';
import { Switch } from '../Switch/Switch';
import { Persona } from '../Persona/Persona';
import './TeamTable.css';

export interface Member {
  name: string;
  email: string;
  role: 'Owner' | 'Admin' | 'Editor' | 'Viewer';
  status?: 'online' | 'away' | 'offline';
  /** Has access to the project. */
  active: boolean;
}

export interface TeamTableProps {
  members: Member[];
  /** Called when someone's access is switched. */
  onToggle?: (member: Member, active: boolean) => void;
  caption?: string;
}

const ROLE_TONES: Record<Member['role'], Tone> = {
  Owner: 'brand',
  Admin: 'info',
  Editor: 'success',
  Viewer: 'neutral',
};

/** Persona + Badge + Switch, row by row: who is on the team, and what they can do. */
export function TeamTable({ members, onToggle, caption = 'Team members' }: TeamTableProps) {
  // What the user switched here, and the prop value it was switched from. When the prop changes
  // (the parent saved, or reloaded the list), the prop wins again.
  const [switched, setSwitched] = useState(() => new Map<string, { from: boolean; on: boolean }>());
  const isActive = (m: Member) => {
    const s = switched.get(m.email);
    return s && s.from === m.active ? s.on : m.active;
  };
  return (
    <div className="vl-team-table">
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Member</th>
            <th scope="col">Role</th>
            <th scope="col">Access</th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) => (
            <tr key={m.email}>
              <td>
                <Persona
                  name={m.name}
                  detail={m.email}
                  {...(m.status ? { status: m.status } : {})}
                />
              </td>
              <td>
                <Badge tone={ROLE_TONES[m.role]}>{m.role}</Badge>
              </td>
              <td>
                <Switch
                  label={`Access for ${m.name}`}
                  hideLabel
                  disabled={m.role === 'Owner'}
                  checked={isActive(m)}
                  onChange={(on) => {
                    setSwitched((prev) => new Map(prev).set(m.email, { from: m.active, on }));
                    onToggle?.(m, on);
                  }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
