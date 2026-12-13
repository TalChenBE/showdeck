/**
 * The landing page: the `HomePage` slot of this site's UI adapter. It replaces the home page's
 * content; the header, search and theme switch stay Showdeck's.
 *
 * The code samples are the real files of this site, imported as text, so what the page shows is
 * what runs (the same rule Showdeck follows for decks).
 */
import { useEffect, useState, type ReactNode } from 'react';
import buttonDeck from '../../src/components/Button/decks/Playground.decks.tsx?raw';
import buttonMeta from '../../src/components/Button/decks/decks.meta.ts?raw';
import svgPlugin from '../svg-plugin/index.ts?raw';
import { GITHUB } from './links.ts';

const INSTALL = 'npm install -D showdeck @showdeck/react-plugin';

/** The site's theme (`data-sd-theme` on `<html>`), kept in sync so the live preview matches it. */
function useSiteTheme(): string {
  const read = () => document.documentElement.dataset['sdTheme'] ?? 'light';
  const [theme, setTheme] = useState(read);
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setTheme(read());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-sd-theme'],
    });
    return () => {
      observer.disconnect();
    };
  }, []);
  return theme;
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="sdh-copy"
      aria-label={label}
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => {
            setCopied(false);
          }, 1500);
        });
      }}
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

/** A code sample in a window frame, with its file name. */
function CodeWindow({ file, code, tall }: { file: string; code: string; tall?: boolean }) {
  return (
    <figure className="sdh-window">
      <figcaption className="sdh-window-bar">
        <span className="sdh-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="sdh-window-title">{file}</span>
        <CopyButton text={code} label={`Copy ${file}`} />
      </figcaption>
      {/* Scrollable code must be reachable by keyboard (axe: scrollable-region-focusable). */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
      <pre className={tall ? 'sdh-code sdh-code--tall' : 'sdh-code'} tabIndex={0}>
        <code>{code.trimEnd()}</code>
      </pre>
    </figure>
  );
}

const icons: Record<string, ReactNode> = {
  file: <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6" />,
  tabs: <path d="M3 7h6V4h6v3h6v13H3zM9 7h12" />,
  sliders: <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M16 4v4M10 10v4M18 16v4" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4" />,
  shield: <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />,
  palette: (
    <path d="M12 3a9 9 0 1 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A4.6 4.6 0 0 0 21 9.8C21 6 17 3 12 3zM7.5 12a1 1 0 1 0 0-.1M9.5 7.5a1 1 0 1 0 0-.1M14.5 7.5a1 1 0 1 0 0-.1" />
  ),
  book: <path d="M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h8M8 11h6" />,
  search: <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4" />,
  plug: <path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4" />,
};

function Icon({ name }: { name: string }) {
  return (
    <svg
      className="sdh-icon"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

const FEATURES = [
  {
    icon: 'file',
    title: 'Examples are just files',
    text: 'A deck is a normal .tsx, .html or .ts file next to your component. No story format, no wrappers. The site shows and copies it byte for byte.',
    href: 'pages/decks',
  },
  {
    icon: 'tabs',
    title: 'Every framework, side by side',
    text: 'Write the same example in React, HTML and TypeScript, and readers get a tab for each. Their pick is remembered.',
    href: 'spark/counter',
  },
  {
    icon: 'sliders',
    title: 'Playgrounds with real code',
    text: 'Controls change the preview in place, and the code under it is written from the current values, ready to paste.',
    href: 'pages/controls',
  },
  {
    icon: 'edit',
    title: 'Edit any example live',
    text: 'Press Edit, change the code, see the result as you type. Share the edited example with a link.',
    href: 'pages/live-editing',
  },
  {
    icon: 'shield',
    title: 'Isolated previews',
    text: 'Each example runs in its own iframe on your own React (18 or 19), or none at all. Global CSS never leaks.',
    href: 'pages/decks',
  },
  {
    icon: 'palette',
    title: 'Looks like your brand',
    text: 'Logo, accent and a preset in three lines. Swap in your own buttons, tabs and tables with a UI adapter.',
    href: 'pages/theming',
  },
  {
    icon: 'book',
    title: 'Docs and guides in MDX',
    text: 'Component pages, guides, callouts, steps, tabs, color palettes and token tables, all from Markdown.',
    href: 'pages/docs-pages',
  },
  {
    icon: 'search',
    title: 'Search, a11y tests, llms.txt',
    text: 'Instant search, one command that renders every example and checks it with axe, and Markdown for AI tools.',
    href: 'pages/testing',
  },
  {
    icon: 'plug',
    title: 'Plugins for anything',
    text: 'A framework plugin is a small object and a renderer. This site renders SVG files with one it wrote itself.',
    href: 'pages/plugins',
  },
];

const STEPS = [
  {
    title: 'Write an example',
    text: 'Put a deck file next to your component. It is the code a user would write: nothing else.',
    code: `// Button/decks/Basic.decks.tsx
import { Button } from '@spark/ui';

export default function Basic() {
  return <Button>Save changes</Button>;
}`,
  },
  {
    title: 'Describe the component',
    text: 'An MDX page next to it places the examples, a playground and the API table.',
    code: `---
title: Button
status: stable
---

<Hero id="basic" />
<Playground id="playground" />
<PropsTable />`,
  },
  {
    title: 'Ship a static site',
    text: 'One command builds a fast static site: host it on GitHub Pages, Netlify or any server.',
    code: `npx showdeck dev     # with hot reload
npx showdeck build   # static site in dist/
npx showdeck test    # every example, checked with axe`,
  },
];

const COMPARE: [string, string, string][] = [
  ['Your examples', 'Plain files you would write anyway', 'A tool-specific story format'],
  [
    'The code readers copy',
    'The example file, byte for byte',
    'Often generated, sometimes different',
  ],
  [
    'Frameworks per example',
    'React, HTML and TypeScript tabs side by side',
    'Usually one per story',
  ],
  ['Your React version', 'Any: the site has its own React', 'Tied to the tool’s React'],
  ['Docs, guides and components', 'One site, one search', 'Often a separate docs site'],
  ['Output', 'A static folder', 'A static folder'],
];

export function HomePage() {
  const theme = useSiteTheme();
  const preview = `preview.html?p=spark&c=button&d=variants&v=react&layout=centered&theme=${theme}`;

  return (
    <div className="sdh" data-landing>
      <section className="sdh-hero" aria-labelledby="sdh-title">
        <div className="sdh-hero-text">
          <p className="sdh-pill">
            <span className="sdh-pill-dot" aria-hidden="true" />A Vite plugin for component docs
          </p>
          <h1 id="sdh-title" className="sdh-title">
            Your components,
            <br />
            <span className="sdh-gradient">shown as they are.</span>
          </h1>
          <p className="sdh-lead">
            Showdeck turns the example files you already write into a fast, searchable docs site:
            live previews, playgrounds, framework tabs and guides. No stories to maintain.
          </p>
          <div className="sdh-actions">
            <a className="sdh-button sdh-button--primary" href="pages/getting-started">
              Get started
            </a>
            <a className="sdh-button" href="spark/button">
              See a component page
            </a>
          </div>
          <div className="sdh-install">
            <code>
              <span aria-hidden="true">$ </span>
              {INSTALL}
            </code>
            <CopyButton text={INSTALL} label="Copy the install command" />
          </div>
        </div>

        <div className="sdh-demo">
          <div className="sdh-demo-preview">
            {/* A new iframe per theme: the preview reads its theme from the URL once. */}
            <iframe
              key={theme}
              title="Live preview: Spark UI button variants"
              src={preview}
              loading="lazy"
              className="sdh-frame"
            />
            <span className="sdh-live">Live</span>
          </div>
          <CodeWindow file="Playground.decks.tsx" code={buttonDeck} />
        </div>
      </section>

      <section className="sdh-strip" aria-label="At a glance">
        <div>
          <strong>3</strong>
          <span>example formats built in</span>
        </div>
        <div>
          <strong>1</strong>
          <span>config file</span>
        </div>
        <div>
          <strong>0</strong>
          <span>story files to maintain</span>
        </div>
        <div>
          <strong>100%</strong>
          <span>static output</span>
        </div>
      </section>

      <section className="sdh-section" aria-labelledby="sdh-how">
        <p className="sdh-eyebrow">How it works</p>
        <h2 id="sdh-how" className="sdh-h2">
          From a file to a docs site in three steps
        </h2>
        <ol className="sdh-steps">
          {STEPS.map((step, i) => (
            <li key={step.title} className="sdh-step">
              <span className="sdh-step-number" aria-hidden="true">
                {i + 1}
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
              {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- scrollable code */}
              <pre className="sdh-code sdh-code--small" tabIndex={0}>
                <code>{step.code}</code>
              </pre>
            </li>
          ))}
        </ol>
      </section>

      <section className="sdh-section" aria-labelledby="sdh-features">
        <p className="sdh-eyebrow">Features</p>
        <h2 id="sdh-features" className="sdh-h2">
          Everything a component library needs
        </h2>
        <ul className="sdh-features">
          {FEATURES.map((f) => (
            <li key={f.title}>
              <a className="sdh-feature" href={f.href}>
                <Icon name={f.icon} />
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="sdh-section sdh-split" aria-labelledby="sdh-controls">
        <div>
          <p className="sdh-eyebrow">Playgrounds</p>
          <h2 id="sdh-controls" className="sdh-h2">
            Controls live next to the example, not inside it
          </h2>
          <p>
            The example file stays clean: it is what your users copy. Titles, descriptions and
            controls go in one <code>decks.meta.ts</code> per folder. Group controls, show one only
            when another has a value, and the playground writes the code for you.
          </p>
          <a className="sdh-link" href="spark/button#playground">
            Try the button playground →
          </a>
        </div>
        <CodeWindow file="decks.meta.ts" code={buttonMeta} tall />
      </section>

      <section className="sdh-section sdh-split sdh-split--reverse" aria-labelledby="sdh-extend">
        <div>
          <p className="sdh-eyebrow">Extend it</p>
          <h2 id="sdh-extend" className="sdh-h2">
            A new framework is one small plugin
          </h2>
          <p>
            Showdeck knows React, HTML and TypeScript. Everything else is a plugin: a list of file
            types, a renderer that mounts them, and optionally a live editor and an API reader. This
            site teaches Showdeck to show <code>.decks.svg</code> files with the plugin on the
            right.
          </p>
          <div className="sdh-actions">
            <a className="sdh-button sdh-button--primary" href="pages/plugins">
              Write a plugin
            </a>
            <a className="sdh-button" href="spark/icon">
              See it running
            </a>
          </div>
        </div>
        <CodeWindow file="svg-plugin/index.ts" code={svgPlugin} tall />
      </section>

      <section className="sdh-section" aria-labelledby="sdh-compare">
        <p className="sdh-eyebrow">Why Showdeck</p>
        <h2 id="sdh-compare" className="sdh-h2">
          Built around the code your users copy
        </h2>
        <div className="sdh-table-wrap">
          <table className="sdh-table">
            <thead>
              <tr>
                <th scope="col">
                  <span className="sdh-visually-hidden">Topic</span>
                </th>
                <th scope="col">Showdeck</th>
                <th scope="col">A typical story tool</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE.map(([topic, ours, theirs]) => (
                <tr key={topic}>
                  <th scope="row">{topic}</th>
                  <td>
                    <span className="sdh-check" aria-hidden="true">
                      ✓
                    </span>{' '}
                    {ours}
                  </td>
                  <td>{theirs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="sdh-cta" aria-labelledby="sdh-cta-title">
        <h2 id="sdh-cta-title">Ready in five minutes</h2>
        <p>Install it, add a config file and one example. Your docs site is running.</p>
        <div className="sdh-actions sdh-actions--center">
          <a className="sdh-button sdh-button--light" href="pages/getting-started">
            Read the quick start
          </a>
          <a className="sdh-button sdh-button--outline" href={GITHUB}>
            Star on GitHub
          </a>
        </div>
      </section>
    </div>
  );
}
