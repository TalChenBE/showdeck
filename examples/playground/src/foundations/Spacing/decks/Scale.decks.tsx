const steps = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16];

export default function Scale() {
  return (
    <div style={{ display: 'grid', gap: 'var(--vl-space-2)' }}>
      {steps.map((step) => (
        <div
          key={step}
          style={{
            display: 'grid',
            gridTemplateColumns: '6rem 1fr',
            alignItems: 'center',
            gap: 'var(--vl-space-3)',
          }}
        >
          <code style={{ fontSize: 'var(--vl-text-xs)', color: 'var(--vl-color-text-muted)' }}>
            space-{step}
          </code>
          <span
            style={{
              inlineSize: `var(--vl-space-${String(step)})`,
              blockSize: '1rem',
              borderRadius: 'var(--vl-radius-sm)',
              background: 'linear-gradient(90deg, var(--vl-color-brand), var(--vl-color-accent))',
            }}
          />
        </div>
      ))}
    </div>
  );
}
