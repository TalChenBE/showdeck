import { useState } from 'react';
import { Alert } from '@acme/ui';

export default function Dismissible() {
  const [open, setOpen] = useState(true);
  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          setOpen(true);
        }}
      >
        Show the alert again
      </button>
    );
  }
  return (
    <Alert
      tone="warning"
      title="Your trial ends in 3 days"
      onDismiss={() => {
        setOpen(false);
      }}
    >
      Add a payment method to keep your projects.
    </Alert>
  );
}
