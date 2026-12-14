import { Icon, icons, type IconName } from '@valence/ui';

export default function Gallery() {
  const names = Object.keys(icons) as IconName[];
  return (
    <ul
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(6.5rem, 1fr))',
        gap: 'var(--vl-space-2)',
        margin: 0,
        padding: 0,
        listStyle: 'none',
      }}
    >
      {names.map((name) => (
        <li
          key={name}
          style={{
            display: 'grid',
            justifyItems: 'center',
            gap: 'var(--vl-space-2)',
            padding: 'var(--vl-space-3)',
            borderRadius: 'var(--vl-radius-md)',
            background: 'var(--vl-color-surface)',
            fontSize: 'var(--vl-text-xs)',
            color: 'var(--vl-color-text-muted)',
          }}
        >
          <Icon name={name} size={24} />
          {name}
        </li>
      ))}
    </ul>
  );
}
