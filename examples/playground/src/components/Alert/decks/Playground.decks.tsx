import { Alert, type AlertProps } from '@acme/ui';

export default function Playground(props: Partial<AlertProps>) {
  return <Alert {...props} title={props.title ?? 'Heads up'} />;
}
