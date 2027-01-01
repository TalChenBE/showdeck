const levels = ['sm', 'md', 'lg'] as const;

export default function Shadows() {
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--vl-space-8)',
        padding: 'var(--vl-space-4)',
      }}
    >
      {levels.map((level) => (
        <div
          key={level}
          style={{
            display: 'grid',
            placeItems: 'center',
            inlineSize: '8rem',
            blockSize: '6rem',
            borderRadius: 'var(--vl-radius-lg)',
            background: 'var(--vl-color-surface-raised)',
            boxShadow: `var(--vl-shadow-${level})`,
            fontFamily: 'var(--vl-font-mono)',
            fontSize: 'var(--vl-text-xs)',
          }}
        >
          shadow-{level}
        </div>
      ))}
    </div>
  );
}
