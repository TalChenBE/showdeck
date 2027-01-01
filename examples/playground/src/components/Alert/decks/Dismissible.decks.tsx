import { useState } from 'react';
import { Alert, Button } from '@valence/ui';

export default function Dismissible() {
  const [open, setOpen] = useState(true);
  if (!open) {
    return (
      <Button
        variant="secondary"
        onClick={() => {
          setOpen(true);
        }}
      >
        Show the alert again
      </Button>
    );
  }
  return (
    <div style={{ inlineSize: '28rem' }}>
      <Alert
        title="Tip: press / to search"
        onDismiss={() => {
          setOpen(false);
        }}
      >
        It works on every page.
      </Alert>
    </div>
  );
}
