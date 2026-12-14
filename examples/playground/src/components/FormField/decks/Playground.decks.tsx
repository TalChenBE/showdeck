import { FormField, type FormFieldProps } from '@valence/ui';

export default function Playground(props: Partial<FormFieldProps>) {
  return (
    <div style={{ inlineSize: '20rem' }}>
      <FormField {...props} label={props.label ?? 'Project name'} />
    </div>
  );
}
