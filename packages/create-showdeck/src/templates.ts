/** The sample component create-showdeck writes, per framework. */
export type Framework = 'react' | 'html';

const docs = (decks: string) => `---
title: Hello
category: Samples
status: beta
summary: A sample component written by create-showdeck. Replace it with your own.
tags: [sample]
---

<Hero id="basic" />

## When to use

This page shows how Showdeck documents a component: a hero preview, examples with their code,
a playground with controls, and the API table.

${decks}

<PropsTable />
`;

const reactComponent = `export interface HelloProps {
  /** Who to greet. */
  name?: string;
  /** Larger text. */
  loud?: boolean;
}

/** Greets someone. */
export function Hello({ name = 'world', loud = false }: HelloProps) {
  return <p style={{ fontSize: loud ? '1.5rem' : '1rem', margin: 0 }}>Hello, {name}!</p>;
}
`;

const reactDeck = `import { Hello } from '../Hello';

export default function Basic(props: { name?: string; loud?: boolean }) {
  return <Hello {...props} />;
}
`;

const reactMeta = `// Titles, descriptions and controls of this folder's examples, so the example files hold only
// the code a user would write (that code is what the site shows).
import type { DecksMeta } from 'showdeck';

export const decks = {
  Basic: {
    title: 'Basic',
    description: 'Edit this file and the preview updates.',
    controls: {
      name: { type: 'text', default: 'world' },
      loud: { type: 'boolean', default: false },
    },
  },
} satisfies DecksMeta;
`;

const element = `/** \`<hello-badge>\`: greets someone. */
export class HelloBadge extends HTMLElement {
  static observedAttributes = ['name'];

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  render() {
    this.textContent = \`Hello, \${this.getAttribute('name') ?? 'world'}!\`;
  }
}

if (!customElements.get('hello-badge')) customElements.define('hello-badge', HelloBadge);
`;

const htmlDeck = `<hello-badge name="world"></hello-badge>
`;

const htmlMeta = `// Titles, descriptions and controls of this folder's examples, so the example files hold only
// the code a user would write (that code is what the site shows).
import type { DecksMeta } from 'showdeck';

export const decks = {
  Basic: {
    title: 'Basic',
    description: 'Edit the markup and the preview updates.',
    controls: {
      name: { type: 'text', default: 'world', bind: 'attr' },
    },
  },
} satisfies DecksMeta;
`;

const previewSetup = (componentsDir: string) =>
  `// Runs once in every preview before the deck: register your custom elements here.
import '../${componentsDir}/Hello/hello-badge.ts';
`;

/** Files relative to the components folder, except `showdeck/…` (relative to the package). */
export function sampleFiles(
  frameworks: Framework[],
  componentsDir: string,
): {
  files: Record<string, string>;
  setup: boolean;
} {
  if (frameworks.includes('react')) {
    return {
      files: {
        'Hello/Hello.tsx': reactComponent,
        'Hello/decks/Basic.decks.tsx': reactDeck,
        'Hello/decks/decks.meta.ts': reactMeta,
        'Hello/Hello.docs.mdx': docs('<Playground id="basic" />'),
      },
      setup: false,
    };
  }
  return {
    files: {
      'Hello/hello-badge.ts': element,
      'Hello/decks/Basic.decks.html': htmlDeck,
      'Hello/decks/decks.meta.ts': htmlMeta,
      'Hello/Hello.docs.mdx': docs('<Playground id="basic" />'),
      'showdeck/preview-setup.ts': previewSetup(componentsDir),
    },
    setup: true,
  };
}
