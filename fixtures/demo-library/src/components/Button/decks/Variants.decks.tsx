import type { ExampleMeta } from 'showdeck';
import { Button } from '../Button';

export const meta = {
  title: 'All variants',
  description: 'Primary for the main action, secondary for the rest, ghost for low emphasis.',
  order: 2,
} satisfies ExampleMeta;

export default function Variants() {
  return (
    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
      <Button variant="primary">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="ghost">Ghost</Button>
      <Button disabled>Disabled</Button>
    </div>
  );
}
