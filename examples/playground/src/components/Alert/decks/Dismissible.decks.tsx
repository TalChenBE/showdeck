import { useState } from 'react';
import type { ExampleMeta } from 'showdeck';
import { Alert } from '../Alert';

export const meta = {
  title: 'Dismissible',
  description: 'Pass onDismiss and the alert gets a close button. Press Edit and change the text.',
  order: 1,
} satisfies ExampleMeta;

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
