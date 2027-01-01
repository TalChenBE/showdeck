import { Switch, type SwitchProps } from '@valence/ui';

export default function Playground(props: Partial<SwitchProps>) {
  return <Switch {...props} label={props.label ?? 'Dark mode'} />;
}
