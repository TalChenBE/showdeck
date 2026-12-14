import { Stat } from '@valence/ui';

export default function Basic() {
  return (
    <div style={{ inlineSize: '16rem' }}>
      <Stat label="Active users" value="12,480" change={8.2} icon="users" />
    </div>
  );
}
