import type { ControlsSchema, ExampleMeta } from 'showdeck';
import { Alert, type AlertProps } from '../Alert';

export const meta = {
  title: 'Playground',
  description: 'Change the tone and the text.',
  order: 0,
} satisfies ExampleMeta;

export const controls = {
  tone: { type: 'radio', options: ['info', 'success', 'warning', 'danger'], default: 'info' },
  title: { type: 'text', default: 'Heads up' },
  children: { type: 'text', default: 'Something you should know.', label: 'Text' },
} satisfies ControlsSchema;

export default function Playground(props: Partial<AlertProps>) {
  return <Alert {...props} title={props.title ?? 'Heads up'} />;
}
