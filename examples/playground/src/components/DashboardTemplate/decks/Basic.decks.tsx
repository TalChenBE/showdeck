import { DashboardTemplate, Skeleton } from '@valence/ui';

export default function Basic() {
  return (
    <DashboardTemplate
      header={<Skeleton shape="box" height="4rem" label="Header" />}
      nav={<Skeleton shape="box" height="20rem" label="Navigation" />}
      title={<Skeleton shape="box" width="12rem" height="2rem" label="Title" />}
      actions={<Skeleton shape="box" width="8rem" height="2.5rem" label="Actions" />}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(10rem, 1fr))',
          gap: 'var(--vl-space-4)',
        }}
      >
        <Skeleton shape="box" label="Stat" />
        <Skeleton shape="box" label="Stat" />
        <Skeleton shape="box" label="Stat" />
      </div>
      <Skeleton shape="box" height="14rem" label="Main content" />
    </DashboardTemplate>
  );
}
