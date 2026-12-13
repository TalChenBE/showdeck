import { describe, expect, it } from 'vitest';
import {
  autoControls,
  componentDefaults,
  controlShapeOf,
  defaultValues,
  eventNames,
  controlVisible,
  humanize,
  validateControls,
  splitUnion,
  toCloneable,
  toDom,
  toHtml,
  toJsx,
  withDefaultBindings,
  type ComponentApi,
  type ControlsSchema,
} from '../src/index.ts';

const buttonSchema = {
  variant: { type: 'select', options: ['primary', 'secondary', 'ghost'], default: 'primary' },
  size: { type: 'radio', options: ['sm', 'md', 'lg'], default: 'md' },
  disabled: { type: 'boolean', default: false },
  children: { type: 'text', default: 'Click me' },
} satisfies ControlsSchema;

const dateSchema = {
  value: { type: 'date', bind: 'attr' },
  locale: { type: 'text', bind: 'attr', default: 'en-US' },
  disabled: { type: 'boolean', bind: 'attr', default: false },
  valueAsDate: { type: 'date' },
  label: { type: 'text', bind: 'slot', slot: 'label' },
  note: { type: 'text', bind: 'slot' },
} satisfies ControlsSchema;

const toggleApi: ComponentApi = {
  tagName: 'demo-toggle',
  members: [
    { name: 'checked', kind: 'attribute', type: 'boolean', description: 'On.' },
    { name: 'disabled', kind: 'attribute', type: 'boolean', default: 'false' },
    { name: 'size', kind: 'property', type: "'s' | 'l'", default: "'s'" },
    { name: 'items', kind: 'property', type: 'string[]' },
  ],
  events: [{ name: 'change' }],
  slots: [{ name: '', description: 'The label.' }, { name: 'icon' }],
  cssParts: [],
  cssProperties: [],
};

const buttonApi: ComponentApi = {
  exportName: 'Button',
  members: [
    {
      name: 'variant',
      kind: 'prop',
      type: '"primary" | "secondary" | "ghost"',
      default: '"primary"',
    },
    { name: 'disabled', kind: 'prop', type: 'boolean | undefined', default: 'false' },
    { name: 'count', kind: 'prop', type: 'number' },
    { name: 'label', kind: 'prop', type: 'string' },
    { name: 'onClick', kind: 'prop', type: '() => void' },
    { name: 'icon', kind: 'prop', type: 'ReactNode' },
    { name: 'style', kind: 'prop', type: '{ color: string }' },
    { name: 'children', kind: 'prop', type: 'ReactNode', required: true },
  ],
  events: [],
  slots: [],
  cssParts: [],
  cssProperties: [],
};

describe('toJsx', () => {
  it('leaves defaults out', () => {
    expect(toJsx('Button', defaultValues(buttonSchema), buttonSchema)).toMatchInlineSnapshot(
      `"<Button />"`,
    );
  });
  it('writes changed values as props and children', () => {
    expect(
      toJsx(
        'Button',
        { variant: 'ghost', disabled: true, size: 'md', children: 'Save' },
        buttonSchema,
      ),
    ).toMatchInlineSnapshot(`"<Button variant="ghost" disabled>Save</Button>"`);
  });
  it('quotes values JSX cannot hold as plain strings', () => {
    expect(
      toJsx(
        'Button',
        { variant: 'say "hi"', children: 'a {b} <c>', disabled: false },
        buttonSchema,
      ),
    ).toMatchInlineSnapshot(`"<Button variant={"say \\"hi\\""}>{"a {b} <c>"}</Button>"`);
  });
  it('writes numbers, false and objects as expressions', () => {
    const schema = {
      n: { type: 'number', default: 1 },
      on: { type: 'boolean', default: true },
      data: { type: 'json' },
    } satisfies ControlsSchema;
    expect(toJsx('Chart', { n: 3, on: false, data: { a: [1, 2] } }, schema)).toMatchInlineSnapshot(
      `"<Chart n={3} on={false} data={{"a":[1,2]}} />"`,
    );
  });
  it('maps slots: default to children, named to props', () => {
    expect(
      toJsx('demo-date-input', { label: 'When', note: 'hi', locale: 'he-IL' }, dateSchema),
    ).toMatchInlineSnapshot(`"<demo-date-input locale="he-IL" label="When">hi</demo-date-input>"`);
  });
  it('breaks long tags over several lines', () => {
    expect(
      toJsx(
        'Button',
        {
          variant: 'secondary',
          size: 'lg',
          disabled: true,
          children: 'A rather long button label',
        },
        buttonSchema,
      ),
    ).toMatchInlineSnapshot(`
      "<Button
        variant="secondary"
        size="lg"
        disabled
      >
        A rather long button label
      </Button>"
    `);
  });
});

describe("the component's defaults", () => {
  // A deck whose control defaults differ from the component's: tone starts at "info", but the
  // component's own default is "neutral"; the text is required and has no default.
  const badgeSchema = {
    tone: { type: 'select', options: ['neutral', 'info'], default: 'info' },
    solid: { type: 'boolean', default: false },
    children: { type: 'text', default: 'New' },
  } satisfies ControlsSchema;
  const badgeApi: ComponentApi = {
    exportName: 'Badge',
    members: [
      { name: 'tone', kind: 'prop', type: '"neutral" | "info"', default: '"neutral"' },
      { name: 'solid', kind: 'prop', type: 'boolean', default: 'false' },
      { name: 'children', kind: 'prop', type: 'ReactNode', required: true },
    ],
    events: [],
    slots: [],
    cssParts: [],
    cssProperties: [],
  };

  it('reads the documented defaults of the controlled props and attributes', () => {
    expect(componentDefaults(badgeSchema, badgeApi)).toEqual({ tone: 'neutral', solid: false });
    expect(componentDefaults({ disabled: { type: 'boolean', bind: 'attr' } }, toggleApi)).toEqual({
      disabled: false,
    });
    expect(componentDefaults(badgeSchema, undefined)).toEqual({});
    // react-docgen-typescript writes string defaults without quotes.
    const unquoted: ComponentApi = {
      ...badgeApi,
      members: [{ name: 'tone', kind: 'prop', type: '"neutral" | "info"', default: 'neutral' }],
    };
    expect(componentDefaults(badgeSchema, unquoted)).toEqual({ tone: 'neutral' });
  });

  it('keeps values the component would not apply by itself, so the code matches the preview', () => {
    const defaults = componentDefaults(badgeSchema, badgeApi);
    expect(toJsx('Badge', defaultValues(badgeSchema), badgeSchema, defaults)).toMatchInlineSnapshot(
      `"<Badge tone="info">New</Badge>"`,
    );
    expect(
      toJsx('Badge', { tone: 'neutral', solid: true, children: 'Draft' }, badgeSchema, defaults),
    ).toMatchInlineSnapshot(`"<Badge solid>Draft</Badge>"`);
  });

  it('without a documented default, leaves out only false', () => {
    const schema = {
      max: { type: 'number', bind: 'attr', default: 5 },
      readonly: { type: 'boolean', bind: 'attr', default: false },
    } satisfies ControlsSchema;
    expect(toHtml('acme-rating', defaultValues(schema), schema, {})).toMatchInlineSnapshot(
      `"<acme-rating max="5"></acme-rating>"`,
    );
  });
});

describe('toDom', () => {
  it('creates the element, sets properties, attributes and slots, and appends it', () => {
    expect(
      toDom(
        'demo-date-input',
        { value: '2026-12-06', locale: 'he-IL', disabled: true, label: 'When', note: 'Pick one' },
        dateSchema,
      ),
    ).toMatchInlineSnapshot(`
      "const el = document.createElement('demo-date-input');
      el.setAttribute('value', '2026-12-06');
      el.setAttribute('locale', 'he-IL');
      el.setAttribute('disabled', '');
      el.textContent = 'Pick one';
      const labelSlot = document.createElement('span');
      labelSlot.slot = 'label';
      labelSlot.textContent = 'When';
      el.append(labelSlot);
      document.body.append(el);"
    `);
  });
  it('sets properties and escapes quotes', () => {
    expect(toDom('demo-date-input', { valueAsDate: '2026-12-24', note: `it's "on"` }, dateSchema))
      .toMatchInlineSnapshot(`
      "const el = document.createElement('demo-date-input');
      el.valueAsDate = new Date('2026-12-24');
      el.textContent = 'it\\'s "on"';
      document.body.append(el);"
    `);
  });
  it('leaves defaults out', () => {
    expect(toDom('demo-date-input', { locale: 'en-US', disabled: false }, dateSchema))
      .toMatchInlineSnapshot(`
        "const el = document.createElement('demo-date-input');
        document.body.append(el);"
      `);
  });
});

describe('toHtml', () => {
  it('writes attributes, booleans by presence', () => {
    expect(
      toHtml(
        'demo-date-input',
        { value: '2026-12-06', locale: 'he-IL', disabled: true },
        dateSchema,
      ),
    ).toMatchInlineSnapshot(
      `"<demo-date-input value="2026-12-06" locale="he-IL" disabled></demo-date-input>"`,
    );
  });
  it('leaves defaults and false booleans out', () => {
    expect(
      toHtml('demo-date-input', { locale: 'en-US', disabled: false }, dateSchema),
    ).toMatchInlineSnapshot(`"<demo-date-input></demo-date-input>"`);
  });
  it('escapes attribute values and text', () => {
    expect(
      toHtml('demo-date-input', { locale: 'a"<b>&', note: '<i>' }, dateSchema),
    ).toMatchInlineSnapshot(
      `"<demo-date-input locale="a&quot;&lt;b&gt;&amp;">&lt;i&gt;</demo-date-input>"`,
    );
  });
  it('puts slots on their own lines when there are several', () => {
    expect(toHtml('demo-date-input', { label: 'When', note: 'Pick one' }, dateSchema))
      .toMatchInlineSnapshot(`
        "<demo-date-input>
          <span slot="label">When</span>
          Pick one
        </demo-date-input>"
      `);
  });
  it('sets property-bound values from a module script', () => {
    expect(toHtml('demo-date-input', { valueAsDate: '2026-12-06', locale: 'he-IL' }, dateSchema))
      .toMatchInlineSnapshot(`
        "<demo-date-input locale="he-IL"></demo-date-input>
        <script type="module">
          const el = document.querySelector("demo-date-input");
          el.valueAsDate = new Date("2026-12-06");
        </script>"
      `);
  });
});

describe('autoControls', () => {
  it('maps React props and skips functions, nodes and objects', () => {
    expect(autoControls(buttonApi)).toEqual({
      variant: { type: 'select', options: ['primary', 'secondary', 'ghost'], default: 'primary' },
      disabled: { type: 'boolean', default: false },
      count: { type: 'number' },
      label: { type: 'text' },
      children: { type: 'text' },
    });
  });
  it('maps attributes, then primitive properties, then slots', () => {
    const schema = autoControls(toggleApi);
    expect(Object.keys(schema)).toEqual([
      'checked',
      'disabled',
      'size',
      'slot:default',
      'slot:icon',
    ]);
    expect(schema['checked']).toEqual({ type: 'boolean', bind: 'attr', description: 'On.' });
    expect(schema['disabled']).toEqual({ type: 'boolean', bind: 'attr', default: false });
    expect(schema['size']).toEqual({
      type: 'select',
      options: ['s', 'l'],
      default: 's',
      bind: 'prop',
    });
    expect(schema['slot:default']).toEqual({
      type: 'text',
      bind: 'slot',
      label: 'Default slot',
      description: 'The label.',
    });
    expect(schema['slot:icon']).toEqual({
      type: 'text',
      bind: 'slot',
      label: 'icon slot',
      slot: 'icon',
    });
  });
  it('is empty without an API', () => {
    expect(autoControls(undefined)).toEqual({});
  });
});

describe('types', () => {
  it('splits unions at the top level only', () => {
    expect(splitUnion(`'a|b' | ((x: 1 | 2) => void) | undefined`)).toEqual([
      `'a|b'`,
      '((x: 1 | 2) => void)',
      'undefined',
    ]);
    expect(splitUnion('(x: 1) => void | undefined')).toEqual(['(x: 1) => void', 'undefined']);
  });
  it('recognizes primitive shapes', () => {
    expect(controlShapeOf('true | false')).toEqual({ type: 'boolean' });
    expect(controlShapeOf('1 | 2')).toEqual({ type: 'select', options: [1, 2] });
    expect(controlShapeOf('Date | null')).toBeUndefined();
  });
});

describe('bindings and events', () => {
  it('binds to attributes the API lists, otherwise leaves the binding as is', () => {
    const schema = withDefaultBindings(
      {
        checked: { type: 'boolean' },
        extra: { type: 'text' },
        slotted: { type: 'text', bind: 'slot' },
      },
      toggleApi,
    );
    expect(schema['checked']?.bind).toBe('attr');
    expect(schema['extra']?.bind).toBeUndefined();
    expect(schema['slotted']?.bind).toBe('slot');
  });
  it('lists API events, on* function props and extra names once', () => {
    expect(eventNames(toggleApi, ['change', 'input'])).toEqual(['change', 'input']);
    expect(eventNames(buttonApi)).toEqual(['onClick']);
  });
});

describe('toCloneable', () => {
  it('keeps data and drops what postMessage cannot clone', () => {
    const cyclic: Record<string, unknown> = { a: 1 };
    cyclic['self'] = cyclic;
    expect(
      toCloneable({ f: () => 1, d: new Date('2026-12-06T00:00:00Z'), cyclic, _private: 1 }),
    ).toEqual({
      f: '[function]',
      d: '2026-12-06T00:00:00.000Z',
      cyclic: { a: 1, self: '[circular]' },
    });
  });
  it('summarizes events and nodes', () => {
    const el = document.createElement('demo-toggle');
    expect(toCloneable(new CustomEvent('change', { detail: { on: true, el } }))).toEqual({
      type: 'change',
      detail: { on: true, el: '<demo-toggle>' },
    });
  });
});

describe('humanize', () => {
  it('turns prop names into labels', () => {
    expect(humanize('readOnly')).toBe('Read only');
    expect(humanize('read-only')).toBe('Read only');
    expect(humanize('read_only')).toBe('Read only');
    expect(humanize('label')).toBe('Label');
    expect(humanize('ariaURL')).toBe('Aria URL');
    expect(humanize('HTMLContent')).toBe('HTML content');
    expect(humanize('size2x')).toBe('Size2x');
  });
});

describe('conditional controls (if)', () => {
  const base = { type: 'text' } as const;
  it('shows a control while its condition holds', () => {
    const eq = { ...base, if: { control: 'variant', eq: 'link' } };
    expect(controlVisible(eq, { variant: 'link' })).toBe(true);
    expect(controlVisible(eq, { variant: 'primary' })).toBe(false);
    const neq = { ...base, if: { control: 'variant', neq: 'ghost' } };
    expect(controlVisible(neq, { variant: 'ghost' })).toBe(false);
    expect(controlVisible(neq, {})).toBe(true);
    const truthy = { ...base, if: { control: 'loading', truthy: true } };
    expect(controlVisible(truthy, { loading: true })).toBe(true);
    expect(controlVisible(truthy, { loading: false })).toBe(false);
    expect(controlVisible(base, {})).toBe(true);
  });
  it('rejects a condition on a control that does not exist', () => {
    const r = validateControls({
      variant: { type: 'select', options: ['a'] },
      href: { type: 'text', if: { control: 'kind', eq: 'link' } },
    });
    expect(r.ok ? [] : r.issues).toEqual([
      'controls.href.if.control: "kind" is not a control of this deck. Use one of: variant',
    ]);
  });
  it('rejects a malformed condition', () => {
    const r = validateControls({ a: { type: 'text', if: { control: 'b' } }, b: { type: 'text' } });
    expect(r.ok ? [] : r.issues).toEqual([
      'controls.a.if: if must be { control, eq }, { control, neq } or { control, truthy }, e.g. { control: "variant", eq: "link" }',
    ]);
  });
});
