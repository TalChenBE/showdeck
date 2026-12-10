import type { ExampleMeta } from 'showdeck';
import { Badge } from '../Badge';

export const meta = {
  title: 'All tones',
  description: 'Outline by default; solid for the one badge that must stand out.',
  order: 1,
} satisfies ExampleMeta;

export default function Tones() {
  return (
    <div style={{ display: 'grid', gap: '0.5rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <Badge>Draft</Badge>
        <Badge tone="info">New</Badge>
        <Badge tone="success">Paid</Badge>
        <Badge tone="warning">Due soon</Badge>
        <Badge tone="danger">Overdue</Badge>
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
        <Badge solid>Draft</Badge>
        <Badge tone="info" solid>
          New
        </Badge>
        <Badge tone="success" solid>
          Paid
        </Badge>
        <Badge tone="warning" solid>
          Due soon
        </Badge>
        <Badge tone="danger" solid>
          Overdue
        </Badge>
      </div>
    </div>
  );
}
