import { Icon, type IconProps } from '@valence/ui';

export default function Playground(props: Partial<IconProps>) {
  return <Icon name={props.name ?? 'star'} {...props} />;
}
