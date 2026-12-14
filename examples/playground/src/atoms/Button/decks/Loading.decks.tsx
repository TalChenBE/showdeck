import { useState } from 'react';
import { Button } from '@valence/ui';

export default function Loading() {
  const [saving, setSaving] = useState(false);
  return (
    <Button
      icon="check"
      loading={saving}
      onClick={() => {
        setSaving(true);
        setTimeout(() => {
          setSaving(false);
        }, 1500);
      }}
    >
      Publish
    </Button>
  );
}
