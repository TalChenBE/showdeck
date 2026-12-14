import { useState, type ReactNode } from 'react';
import './Switch.css';

export interface SwitchProps {
  /** What the switch turns on. Shown next to it. */
  label: ReactNode;
  /** Controlled state. Pair it with `onChange`. */
  checked?: boolean;
  /** Starting state when uncontrolled. */
  defaultChecked?: boolean;
  /** Called with the new state. */
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  /** Hides the label visually; screen readers still read it. */
  hideLabel?: boolean;
}

/** Turns a setting on or off, right away. */
export function Switch({
  label,
  checked,
  defaultChecked = false,
  onChange,
  disabled = false,
  hideLabel = false,
}: SwitchProps) {
  const [own, setOwn] = useState(defaultChecked);
  const on = checked ?? own;
  return (
    <label className={`vl-switch${disabled ? ' vl-switch--disabled' : ''}`}>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        disabled={disabled}
        className="vl-switch__track vl-focusable"
        onClick={() => {
          setOwn(!on);
          onChange?.(!on);
        }}
      >
        <span className="vl-switch__thumb" />
      </button>
      <span className={hideLabel ? 'vl-visually-hidden' : 'vl-switch__label'}>{label}</span>
    </label>
  );
}
