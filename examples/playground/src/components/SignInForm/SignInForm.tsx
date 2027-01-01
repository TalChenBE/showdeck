import { useState, type ComponentProps } from 'react';
import { flushSync } from 'react-dom';
import { Button } from '../Button/Button';
import { Switch } from '../Switch/Switch';
import { Alert } from '../Alert/Alert';
import { FormField } from '../FormField/FormField';
import './SignInForm.css';

export interface SignInValues {
  email: string;
  password: string;
  remember: boolean;
}

export interface SignInFormProps {
  /** Called with the values once they pass the form's own checks. */
  onSubmit?: (values: SignInValues) => void;
  /** An error from the server, e.g. "Wrong email or password". Shown as an alert. */
  error?: string;
  /** Shows the button's loading state while the server answers. */
  loading?: boolean;
  /** The heading. */
  title?: string;
}

/**
 * FormFields + Switch + Button + Alert: a complete sign-in. It checks the fields itself and only
 * calls `onSubmit` with values that make sense.
 */
export function SignInForm({
  onSubmit,
  error,
  loading = false,
  title = 'Welcome back',
}: SignInFormProps) {
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const submit: ComponentProps<'form'>['onSubmit'] = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (name: string) => {
      const value = data.get(name);
      return typeof value === 'string' ? value : '';
    };
    const email = text('email').trim();
    const password = text('password');
    const next = {
      ...(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
        ? {}
        : { email: 'Enter an email like name@company.com.' }),
      ...(password.length >= 8 ? {} : { password: 'Use at least 8 characters.' }),
    };
    // Render the messages first, so the focused field already says what's wrong.
    flushSync(() => {
      setErrors(next);
    });
    const firstInvalid = Object.keys(next)[0];
    if (firstInvalid) {
      // Take keyboard and screen reader users straight to what needs fixing.
      const field = form.elements.namedItem(firstInvalid);
      if (field instanceof HTMLInputElement) field.focus();
      return;
    }
    onSubmit?.({ email, password, remember: data.get('remember') === 'on' });
  };
  return (
    <form className="vl-sign-in" noValidate onSubmit={submit}>
      <div className="vl-sign-in__head">
        <h2 className="vl-sign-in__title">{title}</h2>
        <p className="vl-sign-in__lead">Sign in to pick up where you left off.</p>
      </div>
      {error && <Alert tone="danger" title={error} />}
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="ada@example.com"
        {...(errors.email ? { error: errors.email } : {})}
      />
      <FormField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        {...(errors.password ? { error: errors.password } : { hint: 'At least 8 characters.' })}
      />
      <div className="vl-sign-in__row">
        <RememberMe />
        <a className="vl-sign-in__link" href="#reset">
          Forgot password?
        </a>
      </div>
      <Button type="submit" size="lg" block loading={loading}>
        Sign in
      </Button>
      <p className="vl-sign-in__foot">
        New here?{' '}
        <a className="vl-sign-in__link" href="#sign-up">
          Create an account
        </a>
      </p>
    </form>
  );
}

/** The Switch is a button, so a hidden input carries its state into the form data. */
function RememberMe() {
  const [on, setOn] = useState(true);
  return (
    <>
      <Switch label="Remember me" checked={on} onChange={setOn} />
      {on && <input type="hidden" name="remember" value="on" />}
    </>
  );
}
