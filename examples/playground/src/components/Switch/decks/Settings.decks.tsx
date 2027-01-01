import { useState } from 'react';
import { Switch } from '@valence/ui';

export default function Settings() {
  const [sync, setSync] = useState(true);
  return (
    <div style={{ display: 'grid', gap: 'var(--vl-space-4)' }}>
      <Switch label="Sync across devices" checked={sync} onChange={setSync} />
      <Switch label="Back up photos" disabled={!sync} defaultChecked />
      <p style={{ margin: 0, color: 'var(--vl-color-text-muted)', fontSize: 'var(--vl-text-sm)' }}>
        Sync is {sync ? 'on' : 'off'}.
      </p>
    </div>
  );
}
