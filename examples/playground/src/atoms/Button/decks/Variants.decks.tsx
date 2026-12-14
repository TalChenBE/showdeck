import { Button } from '@valence/ui';

export default function Variants() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--vl-space-3)' }}>
      <Button>Save changes</Button>
      <Button variant="secondary">Cancel</Button>
      <Button variant="ghost" icon="plus">
        Add member
      </Button>
      <Button variant="danger">Delete project</Button>
      <Button variant="secondary" icon="settings" aria-label="Settings" />
    </div>
  );
}
