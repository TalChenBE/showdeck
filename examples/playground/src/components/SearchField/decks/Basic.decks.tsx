import { SearchField } from '@valence/ui';

export default function Basic() {
  return (
    <div style={{ inlineSize: '24rem' }}>
      <SearchField placeholder="Search projects, people, docs…" withButton />
    </div>
  );
}
