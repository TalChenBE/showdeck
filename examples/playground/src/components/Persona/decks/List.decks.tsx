import { Persona } from '@valence/ui';

export default function List() {
  return (
    <div style={{ display: 'grid', gap: 'var(--vl-space-4)' }}>
      <Persona name="Ada Lovelace" detail="Engineering · London" status="online" badge="Admin" />
      <Persona name="Alan Turing" detail="Research · Manchester" status="away" />
      <Persona
        name="Katherine Johnson"
        detail="Invited 2 days ago"
        badge="Pending"
        badgeTone="warning"
      />
    </div>
  );
}
