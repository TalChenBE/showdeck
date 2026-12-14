import { Avatar, type AvatarProps } from '@valence/ui';

export default function Playground(props: Partial<AvatarProps>) {
  return <Avatar {...props} name={props.name ?? 'Grace Hopper'} />;
}
