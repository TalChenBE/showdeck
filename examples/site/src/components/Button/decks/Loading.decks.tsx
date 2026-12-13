import { useState } from 'react';
import { Button } from '@spark/ui';

export default function Loading() {
  const [saving, setSaving] = useState(false);
  const save = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
    }, 1500);
  };
  return (
    <Button loading={saving} onClick={save}>
      {saving ? 'Saving…' : 'Save changes'}
    </Button>
  );
}
