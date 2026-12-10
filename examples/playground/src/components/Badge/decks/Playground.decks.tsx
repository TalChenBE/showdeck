import type { ControlsSchema, ExampleMeta } from 'showdeck';
import { Badge, type BadgeProps } from '../Badge';

export const meta = {
  title: 'Playground',
  description: 'Pick a tone and a style.',
  order: 0,
} satisfies ExampleMeta;

export const controls = {
  tone: {
    type: 'select',
    options: ['neutral', 'info', 'success', 'warning', 'danger'],
    default: 'info',
  },
  solid: { type: 'boolean', default: false },
  children: { type: 'text', default: 'New', label: 'Text' },
} satisfies ControlsSchema;

export default function Playground(props: Partial<BadgeProps>) {
  return <Badge {...props}>{props.children ?? 'New'}</Badge>;
}
