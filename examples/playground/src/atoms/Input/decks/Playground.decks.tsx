import { Input, type InputProps } from '@valence/ui';

export default function Playground(props: InputProps) {
  return (
    <div style={{ inlineSize: '18rem' }}>
      <Input aria-label="Playground input" {...props} />
    </div>
  );
}
