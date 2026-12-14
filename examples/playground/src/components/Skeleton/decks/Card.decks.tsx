import { Skeleton } from '@valence/ui';

export default function Card() {
  return (
    <div
      style={{
        display: 'grid',
        gap: 'var(--vl-space-4)',
        inlineSize: '18rem',
        padding: 'var(--vl-space-4)',
        border: '1px solid var(--vl-color-border)',
        borderRadius: 'var(--vl-radius-lg)',
      }}
    >
      <Skeleton shape="box" height="8rem" label="Image" />
      <Skeleton lines={2} />
      <Skeleton shape="box" height="2.5rem" width="8rem" />
    </div>
  );
}
