import { FormField } from '@valence/ui';

export default function Basic() {
  return (
    <div style={{ inlineSize: '20rem' }}>
      <FormField
        label="Work email"
        type="email"
        placeholder="ada@example.com"
        hint="We'll send the invite here."
        required
      />
    </div>
  );
}
