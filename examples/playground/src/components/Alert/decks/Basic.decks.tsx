import { Alert } from '@valence/ui';

export default function Basic() {
  return (
    <div style={{ inlineSize: '28rem' }}>
      <Alert tone="success" title="Project published">
        Everyone on your team can see it now.
      </Alert>
    </div>
  );
}
