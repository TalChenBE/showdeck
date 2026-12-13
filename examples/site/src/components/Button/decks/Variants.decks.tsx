import { Button } from '@spark/ui';

export default function Variants() {
  return (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <Button>Get started</Button>
      <Button variant="secondary">Read the guide</Button>
      <Button variant="ghost">Maybe later</Button>
    </div>
  );
}
