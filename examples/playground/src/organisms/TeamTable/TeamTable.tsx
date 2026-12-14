import { useState } from 'react';
import { Badge, type Tone } from '../../atoms/Badge/Badge';
import { Switch } from '../../atoms/Switch/Switch';
import { Persona } from '../../molecules/Persona/Persona';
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
  const [active, setActive] = useState(() => new Map(members.map((m) => [m.email, m.active])));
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
                  checked={active.get(m.email) ?? false}
                  onChange={(on) => {
                    setActive((prev) => new Map(prev).set(m.email, on));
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
