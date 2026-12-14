import { Stat } from '@valence/ui';

export default function Row() {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(12rem, 1fr))',
        gap: 'var(--vl-space-4)',
      }}
    >
      <Stat label="Revenue" value="$48.2k" change={12} icon="chart" />
      <Stat label="New sign-ups" value="1,204" change={-3.1} icon="user" />
      <Stat label="Errors" value="23" change={-40} upIsBad icon="warning" />
    </div>
  );
}
