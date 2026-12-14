import { useState } from 'react';
import { Button } from '../../atoms/Button/Button';
import { Icon } from '../../atoms/Icon/Icon';
import { Input } from '../../atoms/Input/Input';
import './SearchField.css';

export interface SearchFieldProps {
  /** Read by screen readers as the search's name. */
  label?: string;
  placeholder?: string;
  /** Called with the text when people press Enter or the button. */
  onSearch?: (query: string) => void;
  /** Shows a Search button. Without it, Enter still searches. */
  withButton?: boolean;
}

/** Icon + Input + Button: one molecule with one job, finding things. */
export function SearchField({
  label = 'Search',
  placeholder = 'Search…',
  onSearch,
  withButton = false,
}: SearchFieldProps) {
  const [query, setQuery] = useState('');
  return (
    <form
      role="search"
      className="vl-search-field"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch?.(query);
      }}
    >
      <span className="vl-search-field__box">
        <Icon name="search" size={18} />
        <Input
          type="search"
          aria-label={label}
          placeholder={placeholder}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
        />
      </span>
      {withButton && (
        <Button type="submit" variant="secondary">
          Search
        </Button>
      )}
    </form>
  );
}
