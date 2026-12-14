import { Alert, type AlertProps } from '@valence/ui';

export default function Playground(props: Partial<AlertProps>) {
  return (
    <div style={{ inlineSize: '28rem' }}>
      <Alert {...props} title={props.title ?? 'Heads up'} />
    </div>
  );
}
