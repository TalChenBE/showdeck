const roles = [
  ['brand', 'on-brand'],
  ['accent', 'bg'],
  ['info-soft', 'info'],
  ['success-soft', 'success'],
  ['warning-soft', 'warning'],
  ['danger-soft', 'danger'],
  ['surface', 'text'],
  ['surface-sunken', 'text-muted'],
] as const;

export default function Semantic() {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(9rem, 1fr))',
        gap: 'var(--vl-space-3)',
      }}
    >
      {roles.map(([bg, fg]) => (
        <div
          key={bg}
          style={{
            display: 'grid',
            alignContent: 'end',
            minBlockSize: '5.5rem',
            padding: 'var(--vl-space-3)',
            borderRadius: 'var(--vl-radius-lg)',
            border: '1px solid var(--vl-color-border)',
            background: `var(--vl-color-${bg})`,
            color: `var(--vl-color-${fg})`,
            fontSize: 'var(--vl-text-xs)',
            fontWeight: 600,
          }}
        >
          {bg}
          <span style={{ fontFamily: 'var(--vl-font-mono)', fontWeight: 400 }}>text: {fg}</span>
        </div>
      ))}
    </div>
  );
}
