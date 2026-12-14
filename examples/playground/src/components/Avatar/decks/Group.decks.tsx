import { Avatar } from '@valence/ui';

const team = ['Ada Lovelace', 'Grace Hopper', 'Alan Turing', 'Katherine Johnson', 'Linus Pauling'];

export default function Group() {
  return (
    <div style={{ display: 'grid', gap: 'var(--vl-space-4)' }}>
      <div style={{ display: 'flex', alignItems: 'end', gap: 'var(--vl-space-3)' }}>
        <Avatar name="Marie Curie" size="sm" />
        <Avatar name="Marie Curie" size="md" />
        <Avatar name="Marie Curie" size="lg" />
        <Avatar name="Marie Curie" size="xl" />
      </div>
      <div style={{ display: 'flex', gap: 'var(--vl-space-3)' }}>
        {team.map((name, i) => (
          <Avatar
            key={name}
            name={name}
            status={i % 3 === 0 ? 'online' : i % 3 === 1 ? 'away' : 'offline'}
          />
        ))}
      </div>
    </div>
  );
}
