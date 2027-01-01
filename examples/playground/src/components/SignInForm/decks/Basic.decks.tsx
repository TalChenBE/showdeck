import { useState } from 'react';
import { Alert, SignInForm } from '@valence/ui';

export default function Basic() {
  const [signedIn, setSignedIn] = useState('');
  if (signedIn)
    return (
      <Alert tone="success" title={`Signed in as ${signedIn}`}>
        That's the whole flow. Reload the example to try again.
      </Alert>
    );
  return (
    <SignInForm
      onSubmit={({ email }) => {
        setSignedIn(email);
      }}
    />
  );
}
