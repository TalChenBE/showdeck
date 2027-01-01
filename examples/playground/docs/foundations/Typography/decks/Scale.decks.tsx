const sizes = ['4xl', '3xl', '2xl', 'xl', 'lg', 'md', 'sm', 'xs'] as const;

export default function Scale() {
  return (
    <div style={{ display: 'grid', gap: 'var(--vl-space-4)' }}>
      {sizes.map((size) => (
        <div
          key={size}
          style={{
            display: 'grid',
            gridTemplateColumns: '4rem 1fr',
            alignItems: 'baseline',
            gap: 'var(--vl-space-4)',
          }}
        >
          <code style={{ color: 'var(--vl-color-text-subtle)', fontSize: 'var(--vl-text-xs)' }}>
            {size}
          </code>
          <span
            style={{
              fontSize: `var(--vl-text-${size})`,
              fontWeight: size.includes('xl') ? 700 : 400,
              letterSpacing: size.includes('xl') ? '-0.02em' : 0,
              lineHeight: 'var(--vl-leading-tight)',
            }}
          >
            Atoms make molecules
          </span>
        </div>
      ))}
    </div>
  );
}
