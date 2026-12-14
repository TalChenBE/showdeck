import { Alert, Button, DashboardTemplate, Header, SideNav, Stat, TeamTable } from '@valence/ui';

export default function DashboardPage() {
  return (
    <DashboardTemplate
      header={<Header user={{ name: 'Ada Lovelace' }} notifications={3} />}
      nav={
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
      }
      title="Good morning, Ada"
      actions={
        <>
          <Button variant="secondary" icon="users">
            Invite
          </Button>
          <Button icon="plus">New project</Button>
        </>
      }
    >
      <Alert tone="warning" title="2 people are waiting for access">
        Review their requests in the team table below.
      </Alert>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(12rem, 1fr))',
          gap: 'var(--vl-space-4)',
        }}
      >
        <Stat label="Revenue" value="$48.2k" change={12} icon="chart" />
        <Stat label="Active users" value="12,480" change={8.2} icon="users" />
        <Stat label="Errors" value="23" change={-40} upIsBad icon="warning" />
      </div>
      <TeamTable
        members={[
          {
            name: 'Ada Lovelace',
            email: 'ada@valence.dev',
            role: 'Owner',
            status: 'online',
            active: true,
          },
          {
            name: 'Grace Hopper',
            email: 'grace@valence.dev',
            role: 'Admin',
            status: 'online',
            active: true,
          },
          {
            name: 'Alan Turing',
            email: 'alan@valence.dev',
            role: 'Editor',
            status: 'away',
            active: true,
          },
          {
            name: 'Katherine Johnson',
            email: 'katherine@valence.dev',
            role: 'Viewer',
            active: false,
          },
          { name: 'Linus Pauling', email: 'linus@valence.dev', role: 'Viewer', active: false },
        ]}
      />
    </DashboardTemplate>
  );
}
