/** The component the guides document: a small button, like one you would already have. */
export const buttonTsx = `import type { ReactNode } from 'react';
import './Button.css';

export interface ButtonProps {
  /** How much attention the button asks for. */
  variant?: 'primary' | 'secondary' | 'danger';
  /** How big the button is. */
  size?: 'small' | 'medium' | 'large';
  /** Blocks clicks. */
  disabled?: boolean;
  /** Called on click. */
  onClick?: () => void;
  /** The button's text. */
  children?: ReactNode;
}

/** Starts an action. */
export function Button({
  variant = 'primary',
  size = 'medium',
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      className={\`button \${variant} \${size}\`}
      {...rest}
    />
  );
}
`;

export const buttonCss = `.button {
  border: 1px solid transparent;
  border-radius: 10px;
  padding: 0.65rem 1.1rem;
  margin: 0 0.5rem 0 0;
  background: #6d28d9;
  color: #fff;
  font: 600 1rem Inter, system-ui, sans-serif;
  cursor: pointer;
}
.button:hover { filter: brightness(1.1); }
.button:active { transform: translateY(1px); }
.button:disabled { opacity: 0.45; cursor: not-allowed; }
.secondary { background: #fff; color: #1e1b4b; border-color: #c4b5fd; }
.danger { background: #be123c; }
.small { padding: 0.35rem 0.75rem; font-size: 0.85rem; }
.large { padding: 0.9rem 1.5rem; font-size: 1.15rem; }
`;

export const variantsDeck = `import { Button } from '../Button';

export default function Variants() {
  return (
    <>
      <Button>Save changes</Button>
      <Button variant="secondary">Cancel</Button>
      <Button variant="danger">Delete</Button>
    </>
  );
}
`;

export const sizesDeck = `import { Button } from '../Button';

export default function Sizes() {
  return (
    <>
      <Button size="small">Small</Button>
      <Button size="medium">Medium</Button>
      <Button size="large">Large</Button>
    </>
  );
}
`;

export const meta = `import type { DecksMeta } from 'showdeck';

export const decks = {
  '*': { layout: 'centered' },
  Variants: {
    title: 'Variants',
    description: 'One primary button per page.',
    order: 1,
  },
  Sizes: { title: 'Sizes', order: 2 },
} satisfies DecksMeta;
`;
