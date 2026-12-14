import { useState } from 'react';
import { FormField } from '@valence/ui';

export default function Validation() {
  const [email, setEmail] = useState('ada@');
  const valid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  return (
    <div style={{ inlineSize: '20rem' }}>
      <FormField
        label="Work email"
        type="email"
        value={email}
        onChange={(event) => {
          setEmail(event.target.value);
        }}
        hint="Looks good."
        {...(valid ? {} : { error: 'Enter an email like name@company.com.' })}
      />
    </div>
  );
}
