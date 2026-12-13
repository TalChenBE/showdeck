import { Badge, type BadgeProps } from '@acme/ui';

export default function Playground(props: Partial<BadgeProps>) {
  return <Badge {...props}>{props.children ?? 'New'}</Badge>;
}
