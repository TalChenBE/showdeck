import { Badge } from '@valence/ui';

const tones = ['neutral', 'brand', 'info', 'success', 'warning', 'danger'] as const;

export default function Tones() {
  return (
    <div style={{ display: 'grid', gap: 'var(--vl-space-3)' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--vl-space-2)' }}>
        {tones.map((tone) => (
          <Badge key={tone} tone={tone}>
            {tone}
          </Badge>
        ))}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--vl-space-2)' }}>
        {tones.map((tone) => (
          <Badge key={tone} tone={tone} solid>
            {tone}
          </Badge>
        ))}
      </div>
    </div>
  );
}
