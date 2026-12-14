const radii = ['sm', 'md', 'lg', 'xl', 'full'] as const;

export default function Radius() {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--vl-space-4)' }}>
      {radii.map((r) => (
        <div key={r} style={{ display: 'grid', justifyItems: 'center', gap: 'var(--vl-space-2)' }}>
          <span
            style={{
              inlineSize: '4.5rem',
              blockSize: '4.5rem',
              borderRadius: `var(--vl-radius-${r})`,
              border: '2px solid var(--vl-color-brand)',
              background: 'var(--vl-color-brand-soft)',
            }}
          />
          <code style={{ fontSize: 'var(--vl-text-xs)', color: 'var(--vl-color-text-muted)' }}>
            {r}
          </code>
        </div>
      ))}
    </div>
  );
}
