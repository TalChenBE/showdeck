import { Input } from '@valence/ui';

export default function States() {
  return (
    <div style={{ display: 'grid', gap: 'var(--vl-space-3)', inlineSize: '18rem' }}>
      <Input aria-label="Default" placeholder="Default" />
      <Input aria-label="Filled" defaultValue="Filled in" />
      <Input aria-label="Invalid" defaultValue="not-an-email" invalid />
      <Input aria-label="Disabled" defaultValue="Disabled" disabled />
    </div>
  );
}
