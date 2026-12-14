import { useState } from 'react';
import { SearchField } from '@valence/ui';

const elements = [
  'Hydrogen',
  'Helium',
  'Lithium',
  'Carbon',
  'Nitrogen',
  'Oxygen',
  'Neon',
  'Sodium',
];

export default function Results() {
  const [query, setQuery] = useState('');
  const hits = elements.filter((e) => e.toLowerCase().includes(query.toLowerCase()));
  return (
    <div style={{ display: 'grid', gap: 'var(--vl-space-3)', inlineSize: '20rem' }}>
      <SearchField label="Search elements" placeholder="Try “on”, then Enter" onSearch={setQuery} />
      <p style={{ margin: 0, color: 'var(--vl-color-text-muted)' }}>
        {query ? `${String(hits.length)} found: ${hits.join(', ') || 'none'}` : 'Every element.'}
      </p>
    </div>
  );
}
