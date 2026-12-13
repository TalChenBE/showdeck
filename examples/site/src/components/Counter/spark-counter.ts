const template = document.createElement('template');
template.innerHTML = `
  <style>
  :host { display: inline-flex; align-items: center; gap: 0.75rem; font-family: var(--spark-font); color: var(--spark-text); }
  .box { display: inline-flex; align-items: center; border: 1px solid var(--spark-border); border-radius: var(--spark-radius); background: var(--spark-surface); }
  button { inline-size: 2.5rem; block-size: 2.5rem; border: 0; background: none; color: inherit; font: 600 1.25rem/1 var(--spark-font); cursor: pointer; border-radius: var(--spark-radius); }
  button:hover:not(:disabled) { background: var(--spark-brand-soft); }
  button:focus-visible { outline: 3px solid var(--spark-brand); outline-offset: -3px; }
  button:disabled { opacity: 0.4; cursor: not-allowed; }
  output { min-inline-size: 3ch; text-align: center; font: 700 1.125rem/1 var(--spark-font); font-variant-numeric: tabular-nums; }
  </style>
  <slot></slot>
  <span class="box" part="box">
    <button type="button" data-step="-1" aria-label="Decrease">−</button>
    <output aria-live="polite"></output>
    <button type="button" data-step="1" aria-label="Increase">+</button>
  </span>
`;

/**
 * A number you change with − and + buttons: quantities, guests, seats.
 *
 * @tag spark-counter
 * @slot - The label, shown before the buttons.
 * @fires change - When the value changes. `detail: { value: number }`.
 * @csspart box - The buttons and the number.
 */
export class SparkCounter extends HTMLElement {
  static readonly observedAttributes = ['value', 'step', 'min', 'max'];

  readonly #output: HTMLOutputElement;
  readonly #buttons: HTMLButtonElement[];

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.append(template.content.cloneNode(true));
    this.#output = root.querySelector('output') as HTMLOutputElement;
    this.#buttons = [...root.querySelectorAll('button')];
    for (const button of this.#buttons) {
      button.addEventListener('click', () => {
        this.#change(Number(button.dataset['step']) * this.step);
      });
    }
  }

  /** The current number. */
  get value(): number {
    return Number(this.getAttribute('value') ?? 0);
  }
  set value(value: number) {
    this.setAttribute('value', String(value));
  }

  /** How much one click adds or removes. */
  get step(): number {
    return Number(this.getAttribute('step') ?? 1);
  }
  set step(value: number) {
    this.setAttribute('step', String(value));
  }

  /** The smallest value. */
  get min(): number {
    return Number(this.getAttribute('min') ?? 0);
  }
  set min(value: number) {
    this.setAttribute('min', String(value));
  }

  /** The largest value. */
  get max(): number {
    return Number(this.getAttribute('max') ?? 10);
  }
  set max(value: number) {
    this.setAttribute('max', String(value));
  }

  connectedCallback(): void {
    this.#render();
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  #change(by: number): void {
    const next = Math.min(this.max, Math.max(this.min, this.value + by));
    if (next === this.value) return;
    this.value = next;
    this.dispatchEvent(new CustomEvent('change', { detail: { value: next }, bubbles: true }));
  }

  #render(): void {
    this.#output.textContent = String(this.value);
    const [less, more] = this.#buttons;
    if (less) less.disabled = this.value <= this.min;
    if (more) more.disabled = this.value >= this.max;
  }
}

if (!customElements.get('spark-counter')) customElements.define('spark-counter', SparkCounter);

declare global {
  interface HTMLElementTagNameMap {
    'spark-counter': SparkCounter;
  }
}
