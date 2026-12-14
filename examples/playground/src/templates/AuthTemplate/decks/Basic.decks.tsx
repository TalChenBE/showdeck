import { AuthTemplate, Skeleton } from '@valence/ui';

export default function Basic() {
  return (
    <AuthTemplate
      aside={<Skeleton shape="box" height="100%" label="Brand panel" />}
      footer={<Skeleton shape="box" width="14rem" height="1rem" label="Small print" />}
    >
      <div
        style={{
          display: 'grid',
          gap: 'var(--vl-space-4)',
          inlineSize: '100%',
          maxInlineSize: '24rem',
        }}
      >
        <Skeleton shape="box" height="2.5rem" width="60%" label="Heading" />
        <Skeleton shape="box" height="18rem" label="Form" />
      </div>
    </AuthTemplate>
  );
}
