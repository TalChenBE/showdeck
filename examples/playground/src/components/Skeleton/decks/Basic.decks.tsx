import { Skeleton } from '@valence/ui';

export default function Basic() {
  return (
    <div style={{ display: 'flex', gap: 'var(--vl-space-3)', inlineSize: '20rem' }}>
      <Skeleton shape="circle" />
      <Skeleton lines={3} />
    </div>
  );
}
