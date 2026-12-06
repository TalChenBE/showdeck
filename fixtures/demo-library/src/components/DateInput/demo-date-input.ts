const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host { display: inline-grid; gap: 0.25rem; font-family: var(--demo-font); color: var(--demo-color-text); }
    label { display: grid; gap: 0.25rem; font-weight: 600; }
    input {
      font: inherit; font-weight: 400; padding-block: 0.375rem; padding-inline: 0.5rem;
      border: 1px solid var(--demo-color-border); border-radius: var(--demo-radius);
      background: var(--demo-color-bg); color: inherit;
    }
    input:focus-visible { outline: 2px solid var(--demo-color-brand); outline-offset: 1px; }
    [part='formatted'] { color: var(--demo-color-muted); font-size: 0.875rem; min-block-size: 1.25em; }
  </style>
  <label part="label"><slot name="label">Date</slot><input part="input" type="date" /></label>
  <span part="formatted" aria-live="polite"></span>
`;

function parseIso(value: string | null): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function toIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * A date field that shows the chosen date formatted for a locale.
 *
 * @tag demo-date-input
 * @summary A localized date field.
 *
 * @slot label - The field label. Defaults to "Date".
 *
 * @fires date-change - Fired when the user picks a date. `detail: { value: string }` (ISO `yyyy-mm-dd`, or `''`).
 *
 * @csspart label - The label, which wraps the slot and the input.
 * @csspart input - The native date input.
 * @csspart formatted - The formatted date under the input.
 */
export class DemoDateInput extends HTMLElement {
  static readonly observedAttributes = ['value', 'min', 'max', 'locale', 'disabled'];

  readonly #input: HTMLInputElement;
  readonly #formatted: HTMLElement;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.append(template.content.cloneNode(true));
    this.#input = root.querySelector('input') as HTMLInputElement;
    this.#formatted = root.querySelector('[part="formatted"]') as HTMLElement;
    this.#input.addEventListener('change', () => {
      this.value = this.#input.value;
      this.dispatchEvent(
        new CustomEvent('date-change', {
          detail: { value: this.value },
          bubbles: true,
          composed: true,
        }),
      );
    });
  }

  /**
   * The selected date as an ISO string (`yyyy-mm-dd`).
   * @attr value
   */
  get value(): string {
    return this.getAttribute('value') ?? '';
  }
  set value(v: string) {
    if (v) this.setAttribute('value', v);
    else this.removeAttribute('value');
  }

  /**
   * Earliest selectable date (ISO).
   * @attr min
   */
  get min(): string {
    return this.getAttribute('min') ?? '';
  }
  set min(v: string) {
    this.setAttribute('min', v);
  }

  /**
   * Latest selectable date (ISO).
   * @attr max
   */
  get max(): string {
    return this.getAttribute('max') ?? '';
  }
  set max(v: string) {
    this.setAttribute('max', v);
  }

  /**
   * BCP 47 locale used to format the date, e.g. `he-IL`.
   * @attr locale
   */
  get locale(): string {
    return this.getAttribute('locale') ?? 'en-US';
  }
  set locale(v: string) {
    this.setAttribute('locale', v);
  }

  /**
   * Disables the field.
   * @attr disabled
   */
  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }
  set disabled(v: boolean) {
    this.toggleAttribute('disabled', v);
  }

  /** The selected date as a `Date` (UTC midnight), or `null`. Property only. */
  get valueAsDate(): Date | null {
    return parseIso(this.value);
  }
  set valueAsDate(date: Date | null) {
    this.value = date ? toIso(date) : '';
  }

  attributeChangedCallback(): void {
    this.#input.value = this.value;
    this.#input.min = this.min;
    this.#input.max = this.max;
    this.#input.disabled = this.disabled;
    const date = this.valueAsDate;
    this.#formatted.textContent = date
      ? new Intl.DateTimeFormat(this.locale, { dateStyle: 'long', timeZone: 'UTC' }).format(date)
      : '';
  }
}

customElements.define('demo-date-input', DemoDateInput);

declare global {
  interface HTMLElementTagNameMap {
    'demo-date-input': DemoDateInput;
  }
}
