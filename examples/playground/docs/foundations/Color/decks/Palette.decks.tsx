import { palette } from '@valence/ui';

export default function Palette() {
  return (
    <div style={{ display: 'grid', gap: 'var(--vl-space-3)' }}>
      {Object.entries(palette).map(([hue, steps]) => (
        <div
          key={hue}
          style={{
            display: 'grid',
            gridTemplateColumns: '4rem 1fr',
            alignItems: 'center',
            gap: 'var(--vl-space-3)',
          }}
        >
          <span
            style={{ fontSize: 'var(--vl-text-xs)', fontWeight: 600, textTransform: 'capitalize' }}
          >
            {hue}
          </span>
          <div
            style={{
              display: 'flex',
              borderRadius: 'var(--vl-radius-md)',
              overflow: 'hidden',
              boxShadow: 'var(--vl-shadow-sm)',
            }}
          >
            {Object.entries(steps).map(([step, value]) => (
              <span
                key={step}
                title={`--vl-${hue}-${step}: ${value}`}
                style={{ flex: 1, blockSize: '2.75rem', background: `var(--vl-${hue}-${step})` }}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
