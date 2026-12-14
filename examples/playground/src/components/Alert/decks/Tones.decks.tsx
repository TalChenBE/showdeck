import { Alert, Button } from '@valence/ui';

export default function Tones() {
  return (
    <div style={{ display: 'grid', gap: 'var(--vl-space-3)', inlineSize: '30rem' }}>
      <Alert title="A new version is ready">Reload to get the latest features.</Alert>
      <Alert tone="success" title="Invite sent">
        Grace will get an email in a minute.
      </Alert>
      <Alert
        tone="warning"
        title="Your trial ends in 3 days"
        action={
          <Button size="sm" variant="secondary">
            Add a payment method
          </Button>
        }
      >
        Keep your projects by choosing a plan.
      </Alert>
      <Alert tone="danger" title="Couldn't save">
        Check your connection and try again.
      </Alert>
    </div>
  );
}
