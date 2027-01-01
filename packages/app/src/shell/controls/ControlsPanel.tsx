import { useState } from 'react';
import {
  controlVisible,
  humanize,
  type ControlDefinition,
  type ControlValues,
  type ControlsSchema,
} from '@showdeckjs/core';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import s from '../shell.module.css';

const label = (name: string, def: ControlDefinition) => def.label ?? humanize(name);

function JsonField({
  value,
  onChange,
  name,
}: {
  value: unknown;
  onChange: (v: unknown) => void;
  name: string;
}) {
  const ui = useUI();
  const [text, setText] = useState(() => JSON.stringify(value ?? null, null, 2));
  const [invalid, setInvalid] = useState(false);
  return (
    <div>
      <ui.TextField
        label={name}
        multiline
        value={text}
        onChange={(t) => {
          setText(t);
          try {
            onChange(JSON.parse(t) as unknown);
            setInvalid(false);
          } catch {
            setInvalid(true);
          }
        }}
      />
      {invalid ? (
        <p className={s.fieldError} role="alert">
          {strings.invalidJson}
        </p>
      ) : null}
    </div>
  );
}

function Field({
  name,
  def,
  value,
  onChange,
}: {
  name: string;
  def: ControlDefinition;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  const ui = useUI();
  const text = label(name, def);
  switch (def.type) {
    case 'boolean':
      return <ui.Switch label={text} checked={value === true} onChange={onChange} />;
    case 'number':
      return (
        <ui.NumberField
          label={text}
          value={typeof value === 'number' ? value : Number.NaN}
          onChange={onChange}
          {...(def.min !== undefined ? { min: def.min } : {})}
          {...(def.max !== undefined ? { max: def.max } : {})}
          {...(def.step !== undefined ? { step: def.step } : {})}
        />
      );
    case 'select':
    case 'radio': {
      // Options may be numbers; the Select works on strings.
      const options = def.options.map((o) => ({ value: String(o), label: String(o) }));
      const none = value === undefined ? [{ value: '', label: '—' }] : [];
      return (
        <ui.Select
          label={text}
          value={typeof value === 'string' || typeof value === 'number' ? String(value) : ''}
          options={[...none, ...options]}
          onChange={(v) => {
            onChange(def.options.find((o) => String(o) === v));
          }}
        />
      );
    }
    case 'color':
    case 'date':
      return (
        <ui.TextField
          label={text}
          type={def.type}
          value={typeof value === 'string' ? value : ''}
          onChange={onChange}
        />
      );
    case 'json':
      return <JsonField name={text} value={value} onChange={onChange} />;
    case 'text':
      return (
        <ui.TextField
          label={text}
          value={typeof value === 'string' ? value : ''}
          onChange={onChange}
          {...(def.multiline ? { multiline: true } : {})}
        />
      );
  }
}

/** One input per control, grouped by `group`, built from the UI adapter. */
export function ControlsPanel({
  schema,
  values,
  onChange,
  onReset,
}: {
  schema: ControlsSchema;
  values: ControlValues;
  onChange: (name: string, value: unknown) => void;
  onReset: () => void;
}) {
  const ui = useUI();
  const groups = new Map<string, [string, ControlDefinition][]>();
  const all = Object.entries(schema);
  for (const [name, def] of all) {
    if (!controlVisible(def, values)) continue;
    const g = def.group ?? '';
    groups.set(g, [...(groups.get(g) ?? []), [name, def]]);
  }
  if (all.length === 0) return <p className={s.muted}>{strings.noControls}</p>;
  return (
    <div className={s.controls} data-showdeck-controls="">
      {[...groups].map(([group, entries]) => (
        <fieldset key={group} className={s.controlGroup}>
          <legend className={group ? s.groupLegend : s.visuallyHidden}>
            {group || strings.controls}
          </legend>
          {entries.map(([name, def]) => (
            <div key={name} className={s.control} data-control={name}>
              <Field
                name={name}
                def={def}
                value={values[name]}
                onChange={(v) => {
                  onChange(name, v);
                }}
              />
              {def.description ? <p className={s.controlHelp}>{def.description}</p> : null}
            </div>
          ))}
        </fieldset>
      ))}
      <div>
        <ui.Button variant="ghost" onClick={onReset}>
          {strings.resetControls}
        </ui.Button>
      </div>
    </div>
  );
}
