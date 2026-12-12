import { Button, type ButtonProps } from '../Button';

export default function Playground(props: Partial<ButtonProps>) {
  return <Button {...props}>{props.children ?? 'Click me'}</Button>;
}
