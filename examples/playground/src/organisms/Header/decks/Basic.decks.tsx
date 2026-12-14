import { Header } from '@valence/ui';

export default function Basic() {
  return (
    <Header
      links={[
        { label: 'Overview', href: '#overview', current: true },
        { label: 'Projects', href: '#projects' },
        { label: 'Team', href: '#team' },
      ]}
      user={{ name: 'Ada Lovelace' }}
      notifications={3}
    />
  );
}
