import { useId } from 'react';
import { Input, type InputProps } from '../../atoms/Input/Input';
import { Label } from '../../atoms/Label/Label';
import './FormField.css';

export interface FormFieldProps extends Omit<InputProps, 'invalid' | 'id'> {
  /** The field's name, shown above the input. */
  label: string;
  /** Help shown under the input until there is an error. */
  hint?: string;
  /** What is wrong. Replaces the hint, turns the field red and is read by screen readers. */
  error?: string;
}

/**
 * Label + Input + a hint or an error: the first molecule. It wires the ids, so screen readers
 * read the label, then the hint or error, every time.
 */
export function FormField({ label, hint, error, required, ...input }: FormFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;
  return (
    <div className="vl-form-field">
      <Label htmlFor={id} {...(required ? { required } : {})}>
        {label}
      </Label>
      <Input
        id={id}
        invalid={error !== undefined}
        required={required}
        {...(message ? { 'aria-describedby': messageId } : {})}
        {...input}
      />
      {message && (
        <p
          id={messageId}
          className={`vl-form-field__message${error ? ' vl-form-field__message--error' : ''}`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
