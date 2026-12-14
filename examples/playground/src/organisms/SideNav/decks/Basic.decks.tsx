import { SideNav } from '@valence/ui';

export default function Basic() {
  return (
    <div style={{ inlineSize: '15rem' }}>
      <SideNav
        heading="Workspace"
        items={[
          { label: 'Overview', href: '#overview', icon: 'home', current: true },
          { label: 'Analytics', href: '#analytics', icon: 'chart' },
          { label: 'Team', href: '#team', icon: 'users', count: 2 },
          { label: 'Inbox', href: '#inbox', icon: 'mail', count: 12 },
          { label: 'Settings', href: '#settings', icon: 'settings' },
        ]}
      />
    </div>
  );
}
