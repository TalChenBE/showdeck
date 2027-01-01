/**
 * The landing page: the `HomePage` slot of the UI adapter. The header, search and theme switch
 * stay Showdeck's. The "zoom out" explorer shows one live example per stage of atomic design, with
 * `blocks.Example`, the same block the docs pages use.
 */
import { useRef, useState, type KeyboardEvent } from 'react';
import type { SlotProps } from 'showdeck';
import { palette } from '../../src/tokens/tokens.ts';

interface Stage {
  id: string;
  name: string;
  /** One sentence: what this stage is. */
  what: string;
  /** What the example on show is made of. */
  madeOf: string[];
  example: { component: string; id: string; title: string };
  href: string;
  count: string;
}

const STAGES: Stage[] = [
  {
    id: 'tokens',
    name: 'Foundations',
    what: 'Named values for color, type, space and motion. The particles every atom is made of.',
    madeOf: ['palette', 'semantic colors', 'light + dark'],
    example: { component: 'color', id: 'semantic', title: 'Semantic colors' },
    href: 'valence/color',
    count: '4 pages',
  },
  {
    id: 'atoms',
    name: 'Atoms',
    what: 'The smallest parts that still mean something. Split one and it stops being useful.',
    madeOf: ['tokens', 'Icon'],
    example: { component: 'button', id: 'variants', title: 'Button' },
    href: 'valence/button',
    count: '9 atoms',
  },
  {
    id: 'molecules',
    name: 'Molecules',
    what: 'A few atoms with one job together. This one finds things.',
    madeOf: ['Icon', 'Input', 'Button'],
    example: { component: 'search-field', id: 'basic', title: 'Search field' },
    href: 'valence/search-field',
    count: '5 molecules',
  },
  {
    id: 'organisms',
    name: 'Organisms',
    what: 'A section of an interface you could name. The search field from one step down is in it.',
    madeOf: ['Search field', 'Button', 'Avatar', 'links'],
    example: { component: 'header', id: 'basic', title: 'Header' },
    href: 'valence/header',
    count: '5 organisms',
  },
  {
    id: 'templates',
    name: 'Templates',
    what: 'Where things go on a page, with placeholders instead of content.',
    madeOf: ['slot: header', 'slot: nav', 'slot: content'],
    example: { component: 'dashboard-template', id: 'basic', title: 'Dashboard template' },
    href: 'valence/dashboard-template',
    count: '2 templates',
  },
  {
    id: 'pages',
    name: 'Pages',
    what: 'The template, filled with real content. The header from two steps down is at the top.',
    madeOf: ['Dashboard template', 'Header', 'Side nav', 'Stats', 'Team table'],
    example: { component: 'dashboard-page', id: 'basic', title: 'Dashboard page' },
    href: 'valence/dashboard-page',
    count: '3 pages',
  },
];

const FORMULAS: { parts: string[]; result: string; href: string }[] = [
  { parts: ['Label', 'Input'], result: 'Form field', href: 'valence/form-field' },
  { parts: ['Icon', 'Input', 'Button'], result: 'Search field', href: 'valence/search-field' },
  { parts: ['Avatar', 'Badge'], result: 'Persona', href: 'valence/persona' },
  {
    parts: ['Form field', 'Switch', 'Alert'],
    result: 'Sign-in form',
    href: 'valence/sign-in-form',
  },
];

const GUIDES = [
  {
    href: 'pages/atomic-design',
    title: 'Atomic design',
    text: 'The five stages, and how to tell which one a part belongs to.',
  },
  {
    href: 'pages/design-tokens',
    title: 'Design tokens',
    text: 'Three tiers of named values, from one TypeScript file.',
  },
  {
    href: 'pages/accessibility',
    title: 'Accessibility',
    text: 'What each stage takes care of, so every page works for everyone.',
  },
  {
    href: 'pages/contributing',
    title: 'Contributing',
    text: 'Add a part: pick its stage, write it, show it.',
  },
  {
    href: 'pages/ai',
    title: 'Build with AI',
    text: 'The docs and the rules your AI coding tool needs to build with Valence.',
  },
];

/** What an AI tool reads on /llms.txt: the parts, smallest to biggest. */
const LLMS_PREVIEW = `## Valence

### Atoms

- [Button](valence/button.md): Starts an action. Four variants, three sizes, icons and a loading state.
- [Input](valence/input.md): A one-line text box.

### Molecules

- [Form field](valence/form-field.md): Label + Input + a hint or an error, wired up for screen readers.

### Organisms

- [Sign-in form](valence/sign-in-form.md): Form fields + Switch + Button + Alert. A complete sign-in.`;

/** Valence's mark, with orbits that turn. Decorative. */
function Atom() {
  return (
    <svg className="vlh-atom" viewBox="-60 -60 120 120" aria-hidden="true">
      <defs>
        <radialGradient id="vlh-nucleus">
          <stop offset="0%" stopColor="#fda4af" />
          <stop offset="100%" stopColor="#f43f5e" />
        </radialGradient>
      </defs>
      {[0, 60, 120].map((angle, i) => (
        <g key={angle} transform={`rotate(${String(angle)})`}>
          <ellipse className="vlh-orbit" rx="52" ry="18" />
          <circle
            className="vlh-electron"
            r="4.5"
            style={{ animationDelay: `${String(i * -1.1)}s` }}
          />
        </g>
      ))}
      <circle r="10" fill="url(#vlh-nucleus)" />
    </svg>
  );
}

/** The stage explorer: a tab per stage (WAI-ARIA tabs, arrow keys move), one live example each. */
function ZoomOut({ blocks, base }: SlotProps) {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const stage = STAGES[active] ?? STAGES[0];
  if (!stage) return null;
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    const step =
      event.key === 'ArrowRight' ? (rtl ? -1 : 1) : event.key === 'ArrowLeft' ? (rtl ? 1 : -1) : 0;
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? STAGES.length - 1
          : step
            ? (active + step + STAGES.length) % STAGES.length
            : -1;
    if (next < 0) return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };
  return (
    <section className="vlh-section" aria-labelledby="vlh-zoom">
      <div className="vlh-section-head">
        <p className="vlh-eyebrow">From atom to page</p>
        <h2 id="vlh-zoom">Zoom out, one stage at a time</h2>
        <p>
          Every stage is built from the one before it. Pick a stage: the example is live, so switch
          its theme or direction and click around.
        </p>
      </div>
      <div className="vlh-ladder" role="tablist" aria-label="Stages">
        {STAGES.map((s, i) => (
          <button
            key={s.id}
            ref={(el) => {
              tabs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`vlh-tab-${s.id}`}
            aria-selected={i === active}
            aria-controls="vlh-stage-panel"
            tabIndex={i === active ? 0 : -1}
            className="vlh-rung"
            data-stage={s.id}
            onClick={() => {
              setActive(i);
            }}
            onKeyDown={onKeyDown}
          >
            <span className="vlh-rung-index" aria-hidden="true">
              {String(i)}
            </span>
            <span className="vlh-rung-name">{s.name}</span>
            <span className="vlh-rung-count">{s.count}</span>
          </button>
        ))}
      </div>
      <div
        className="vlh-stage"
        role="tabpanel"
        id="vlh-stage-panel"
        aria-labelledby={`vlh-tab-${stage.id}`}
        data-stage={stage.id}
      >
        <div className="vlh-stage-text">
          <h3>{stage.name}</h3>
          <p>{stage.what}</p>
          <p className="vlh-made-of-label">This one is made of</p>
          <ul className="vlh-chips">
            {stage.madeOf.map((part) => (
              <li key={part}>{part}</li>
            ))}
          </ul>
          <a className="vlh-link" href={`${base}${stage.href}`}>
            Open {stage.example.title} →
          </a>
        </div>
        <div className="vlh-stage-example">
          <blocks.Example
            key={stage.id}
            product="valence"
            component={stage.example.component}
            id={stage.example.id}
            hideCode
          />
        </div>
      </div>
    </section>
  );
}

export function HomePage({ blocks, base }: SlotProps) {
  const swatches = [palette.indigo, palette.rose, palette.slate];
  return (
    <div className="vlh" data-valence-home>
      <section className="vlh-hero" aria-labelledby="vlh-title">
        <div className="vlh-hero-text">
          <p className="vlh-pill">
            <span aria-hidden="true">⚛</span> An atomic design system
          </p>
          <h1 id="vlh-title">
            Small parts. <span className="vlh-gradient">Whole interfaces.</span>
          </h1>
          <p className="vlh-lead">
            Valence builds every screen from the same small set of parts: tokens make atoms, atoms
            make molecules, and so on up to whole pages. Change one token and every page follows.
          </p>
          <div className="vlh-actions">
            <a className="vlh-button vlh-button--primary" href={`${base}pages/atomic-design`}>
              Learn atomic design
            </a>
            <a className="vlh-button" href={`${base}valence`}>
              Browse all 28 parts
            </a>
          </div>
        </div>
        <div className="vlh-hero-art">
          <Atom />
          <ol className="vlh-orbit-labels" aria-label="The stages, smallest first">
            {STAGES.map((s) => (
              <li key={s.id}>{s.name}</li>
            ))}
          </ol>
        </div>
      </section>

      <ZoomOut blocks={blocks} base={base} />

      <section className="vlh-section" aria-labelledby="vlh-formulas">
        <div className="vlh-section-head">
          <p className="vlh-eyebrow">The chemistry</p>
          <h2 id="vlh-formulas">Parts bond into bigger parts</h2>
          <p>
            A molecule adds what its atoms can't do alone. An organism does the same with molecules.
          </p>
        </div>
        <ul className="vlh-formulas">
          {FORMULAS.map((f) => (
            <li key={f.result}>
              <a className="vlh-formula" href={`${base}${f.href}`}>
                {f.parts.map((part, i) => (
                  <span key={part} className="vlh-formula-part">
                    {i > 0 && (
                      <span className="vlh-plus" aria-hidden="true">
                        +
                      </span>
                    )}
                    <span className="vlh-element">{part}</span>
                  </span>
                ))}
                <span className="vlh-equals" aria-hidden="true">
                  =
                </span>
                <span className="vlh-element vlh-element--result">{f.result}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="vlh-section vlh-tokens" aria-labelledby="vlh-tokens">
        <div className="vlh-section-head">
          <p className="vlh-eyebrow">Under everything</p>
          <h2 id="vlh-tokens">One file of tokens</h2>
          <p>
            Every color, size and timing lives in <code>tokens.ts</code>. The components read it as
            CSS variables; the Foundations pages read it to draw their tables. Nothing drifts.
          </p>
          <a className="vlh-link" href={`${base}pages/design-tokens`}>
            How the three tiers work →
          </a>
        </div>
        <div className="vlh-bands" aria-hidden="true">
          {swatches.map((steps, i) => (
            <div key={i} className="vlh-band">
              {Object.entries(steps).map(([step, value]) => (
                <span key={step} style={{ background: value }} />
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="vlh-section vlh-ai" aria-labelledby="vlh-ai">
        <div className="vlh-section-head">
          <p className="vlh-eyebrow">Works with your AI tools</p>
          <h2 id="vlh-ai">Docs an AI can read</h2>
          <p>
            Every page here is also plain Markdown, with the props and the tokens written out as
            tables. Point your coding assistant at <code>llms.txt</code> and it builds with Valence
            parts, in the right order, instead of inventing its own.
          </p>
          <a className="vlh-link" href={`${base}pages/ai`}>
            Set up your AI tool →
          </a>
        </div>
        <blocks.Code code={LLMS_PREVIEW} language="md" title="llms.txt" />
      </section>

      <section className="vlh-section" aria-labelledby="vlh-guides">
        <div className="vlh-section-head">
          <p className="vlh-eyebrow">Guides</p>
          <h2 id="vlh-guides">Read the system</h2>
        </div>
        <ul className="vlh-guides">
          {GUIDES.map((g) => (
            <li key={g.href}>
              <a className="vlh-guide" href={`${base}${g.href}`}>
                <span className="vlh-guide-title">{g.title}</span>
                <span className="vlh-guide-text">{g.text}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
