import type { PreviewEvent } from '@showdeckjs/core';
import { useHighlighted } from '../highlight.tsx';
import { strings } from '../strings.ts';
import { useUI } from '../ui-context.tsx';
import s from '../shell.module.css';

function EventDetail({ detail }: { detail: unknown }) {
  const ui = useUI();
  const code = JSON.stringify(detail, null, 2);
  return (
    <ui.CodeBlock code={code} language="json">
      {useHighlighted(code, 'json')}
    </ui.CodeBlock>
  );
}

/** Keeps at most this many events, newest first. */
export const MAX_EVENTS = 50;

export function addEvent(list: PreviewEvent[], event: PreviewEvent): PreviewEvent[] {
  return [event, ...list].slice(0, MAX_EVENTS);
}

const time = (t: number) =>
  new Date(t).toLocaleTimeString(undefined, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    fractionalSecondDigits: 3,
  } as Intl.DateTimeFormatOptions);

/** The last events the preview reported: name, time and a collapsed detail. */
export function EventsPanel({ events, onClear }: { events: PreviewEvent[]; onClear: () => void }) {
  const ui = useUI();
  return (
    <section className={s.events} aria-label={strings.events} data-showdeck-events="">
      <div className={s.eventsHeader}>
        <h3 className={s.panelTitle}>{strings.events}</h3>
        {events.length > 0 ? (
          <ui.Button variant="ghost" onClick={onClear}>
            {strings.clearEvents}
          </ui.Button>
        ) : null}
      </div>
      {events.length === 0 ? (
        <p className={s.muted}>{strings.noEvents}</p>
      ) : (
        <ol className={s.eventList} aria-live="polite">
          {events.map((e, i) => (
            <li key={`${String(e.time)}-${String(events.length - i)}`} data-event={e.name}>
              {e.detail === undefined ? (
                <span className={s.eventRow}>
                  <code>{e.name}</code> <time className={s.muted}>{time(e.time)}</time>
                </span>
              ) : (
                <details>
                  <summary className={s.eventRow}>
                    <code>{e.name}</code> <time className={s.muted}>{time(e.time)}</time>
                  </summary>
                  <EventDetail detail={e.detail} />
                </details>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
