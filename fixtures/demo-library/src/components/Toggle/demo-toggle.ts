const template = document.createElement('template');
template.innerHTML = `
  <style>
    :host { display: inline-flex; align-items: center; gap: 0.5rem; font-family: var(--demo-font); color: var(--demo-color-text); }
    :host([disabled]) { opacity: 0.5; }
    button {
      position: relative; inline-size: 2.5rem; block-size: 1.5rem; padding: 0;
      border: 1px solid var(--demo-color-border); border-radius: 999px;
      background: var(--demo-color-surface); cursor: pointer;
    }
    button:focus-visible { outline: 2px solid var(--demo-color-brand); outline-offset: 2px; }
    button:disabled { cursor: not-allowed; }
    .thumb {
      position: absolute; inset-block-start: 2px; inset-inline-start: 2px;
      inline-size: 1.125rem; block-size: 1.125rem; border-radius: 50%;
      background: var(--demo-color-muted); transition: transform 120ms ease;
    }
    :host([checked]) button { background: var(--demo-color-brand); border-color: var(--demo-color-brand); }
    :host([checked]) .thumb { background: var(--demo-color-brand-text); transform: translateX(1rem); }
    :host([checked]:dir(rtl)) .thumb { transform: translateX(-1rem); }
  </style>
  <button part="track" role="switch" aria-checked="false" aria-labelledby="label" type="button">
    <span class="thumb" part="thumb"></span>
  </button>
  <span id="label" part="label"><slot></slot></span>
`;

/**
 * An on/off switch.
 *
 * @tag demo-toggle
 * @summary An accessible on/off switch.
 *
 * @slot - The label text.
 *
 * @fires change - Fired when the user toggles the switch. `detail: { checked: boolean }`.
 *
 * @csspart track - The switch track (the button).
 * @csspart thumb - The moving thumb.
 * @csspart label - The label wrapper.
 *
 * @cssprop --demo-color-brand - Track color when on.
 */
export class DemoToggle extends HTMLElement {
  static readonly observedAttributes = ['checked', 'disabled'];

  readonly #button: HTMLButtonElement;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.append(template.content.cloneNode(true));
    this.#button = root.querySelector('button') as HTMLButtonElement;
    this.#button.addEventListener('click', () => {
      if (this.disabled) return;
      this.checked = !this.checked;
      this.dispatchEvent(
        new CustomEvent('change', {
          detail: { checked: this.checked },
          bubbles: true,
          composed: true,
        }),
      );
    });
  }

  /**
   * Whether the switch is on.
   * @attr checked
   */
  get checked(): boolean {
    return this.hasAttribute('checked');
  }
  set checked(value: boolean) {
    this.toggleAttribute('checked', value);
  }

  /**
   * Disables the switch.
   * @attr disabled
   */
  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }
  set disabled(value: boolean) {
    this.toggleAttribute('disabled', value);
  }

  attributeChangedCallback(): void {
    this.#button.setAttribute('aria-checked', String(this.checked));
    this.#button.disabled = this.disabled;
  }
}

customElements.define('demo-toggle', DemoToggle);

declare global {
  interface HTMLElementTagNameMap {
    'demo-toggle': DemoToggle;
  }
}
