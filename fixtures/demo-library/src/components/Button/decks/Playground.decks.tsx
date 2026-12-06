import type { ControlsSchema, ExampleMeta } from 'showdeck';
import { Button, type ButtonProps } from '../Button';

export const meta = {
  title: 'Playground',
  description: 'Try every variant and size.',
  order: 0,
} satisfies ExampleMeta;

export const controls = {
  variant: { type: 'select', options: ['primary', 'secondary', 'ghost'], default: 'primary' },
  size: { type: 'radio', options: ['sm', 'md', 'lg'], default: 'md' },
  disabled: { type: 'boolean', default: false },
  children: { type: 'text', default: 'Click me', label: 'Label' },
} satisfies ControlsSchema;

export default function Playground(props: Partial<ButtonProps>) {
  return <Button {...props}>{props.children ?? 'Click me'}</Button>;
}
