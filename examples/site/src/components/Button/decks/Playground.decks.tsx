import { Button, type ButtonProps } from '@spark/ui';

export default function Playground(props: Partial<ButtonProps>) {
  return <Button {...props}>{props.children ?? 'Get started'}</Button>;
}
