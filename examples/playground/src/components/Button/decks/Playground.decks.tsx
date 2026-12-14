import { Button, type ButtonProps } from '@valence/ui';

export default function Playground(props: ButtonProps) {
  return <Button {...props}>{props.children ?? 'Button'}</Button>;
}
