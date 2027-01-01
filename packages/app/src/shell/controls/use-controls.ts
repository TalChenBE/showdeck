import { useCallback, useMemo, useState } from 'react';
import {
  defaultValues,
  type ControlValues,
  type ControlsSchema,
  type PreviewEvent,
} from '@showdeckjs/core';
import { addEvent } from './EventsPanel.tsx';

/** Control values and the event log of one preview. Both start over when `resetKey` changes. */
export function useControls(schema: ControlsSchema, resetKey: string) {
  const defaults = useMemo(() => defaultValues(schema), [schema]);
  const [state, setState] = useState<{ key: string; values: ControlValues }>({
    key: resetKey,
    values: defaults,
  });
  const [log, setLog] = useState<{ key: string; events: PreviewEvent[] }>({
    key: resetKey,
    events: [],
  });
  const values = state.key === resetKey ? state.values : defaults;
  const events = log.key === resetKey ? log.events : [];
  return {
    values,
    events,
    set: useCallback(
      (name: string, value: unknown) => {
        setState((s) => ({
          key: resetKey,
          values: { ...(s.key === resetKey ? s.values : defaults), [name]: value },
        }));
      },
      [resetKey, defaults],
    ),
    reset: useCallback(() => {
      setState({ key: resetKey, values: defaults });
    }, [resetKey, defaults]),
    onEvent: useCallback(
      (e: PreviewEvent) => {
        setLog((l) => ({ key: resetKey, events: addEvent(l.key === resetKey ? l.events : [], e) }));
      },
      [resetKey],
    ),
    clearEvents: useCallback(() => {
      setLog({ key: resetKey, events: [] });
    }, [resetKey]),
  };
}
