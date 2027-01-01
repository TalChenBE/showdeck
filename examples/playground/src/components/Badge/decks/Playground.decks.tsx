import { Badge, type BadgeProps } from '@valence/ui';

export default function Playground(props: Partial<BadgeProps>) {
  return <Badge {...props}>{props.children ?? 'New'}</Badge>;
}
