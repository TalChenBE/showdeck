const template = document.createElement('template');
template.innerHTML = `
  <style>
  :host { display: inline-flex; align-items: center; gap: var(--vl-space-2, 0.5rem); font-family: var(--vl-font-sans); font-size: var(--vl-text-sm, 0.875rem); color: var(--vl-color-text-muted); }
  .stars { display: inline-flex; gap: 0.125rem; }
  button, span.star {
    display: grid; padding: 0; border: 0; background: none;
    color: var(--vl-color-border-strong);
  }
  button { cursor: pointer; border-radius: var(--vl-radius-sm, 4px); transition: transform var(--vl-duration-fast, 120ms) var(--vl-ease-spring, ease); }
  button:hover { transform: scale(1.15); }
  button:focus-visible { outline: 2px solid var(--vl-color-focus); outline-offset: 2px; }
  svg { inline-size: 1.4rem; block-size: 1.4rem; fill: currentColor; }
  .star.on { color: var(--vl-rating-color, var(--vl-color-star)); }
  </style>
  <span class="stars" part="stars"></span><slot></slot>
`;

const STAR =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 14.6 9l6 .8-4.4 4.1 1.1 6L12 17l-5.3 2.9 1.1-6L3.4 9.8l6-.8z"/></svg>';

/**
 * A star rating that people can set, or a read-only score. A Web Component, so it works in any
 * framework, or with none.
 *
 * @tag vl-rating
 * @summary Shows or sets a rating out of a number of stars.
 *
 * @slot - The label, shown after the stars.
 *
 * @fires change - Fired when the user picks a rating. `detail: { value: number }`.
 *
 * @csspart stars - The row of stars.
 *
 * @cssprop --vl-rating-color - Color of a filled star. Default: `--vl-color-star`.
 */
export class VlRating extends HTMLElement {
  static readonly observedAttributes = ['value', 'max', 'readonly'];

  readonly #stars: HTMLElement;

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.append(template.content.cloneNode(true));
    this.#stars = root.querySelector('.stars') as HTMLElement;
  }

  /**
   * The rating, from 0 to max.
   * @attr value
   */
  get value(): number {
    return Number(this.getAttribute('value') ?? 0);
  }
  set value(value: number) {
    this.setAttribute('value', String(value));
  }

  /**
   * Number of stars.
   * @attr max
   */
  get max(): number {
    return Number(this.getAttribute('max') ?? 5);
  }
  set max(value: number) {
    this.setAttribute('max', String(value));
  }

  /**
   * Shows the rating without letting people change it.
   * @attr readonly
   */
  get readonly(): boolean {
    return this.hasAttribute('readonly');
  }
  set readonly(value: boolean) {
    this.toggleAttribute('readonly', value);
  }

  connectedCallback(): void {
    this.#render();
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  /** What the stars were built for. A new value only updates them, so focus stays on the star. */
  #builtFor = '';

  #render(): void {
    const { value, max, readonly } = this;
    const shape = `${String(max)}:${String(readonly)}`;
    if (shape !== this.#builtFor) {
      this.#builtFor = shape;
      this.#build(max, readonly);
    }
    if (readonly) {
      this.#stars.setAttribute('aria-label', `Rated ${String(value)} out of ${String(max)}`);
    }
    this.#stars.querySelectorAll('.star').forEach((star, i) => {
      star.classList.toggle('on', i + 1 <= value);
      if (star instanceof HTMLButtonElement)
        star.setAttribute('aria-pressed', String(i + 1 === value));
    });
  }

  #build(max: number, readonly: boolean): void {
    this.#stars.replaceChildren();
    if (readonly) {
      this.#stars.setAttribute('role', 'img');
    } else {
      this.#stars.removeAttribute('role');
      this.#stars.removeAttribute('aria-label');
    }
    for (let n = 1; n <= max; n++) {
      const star = document.createElement(readonly ? 'span' : 'button');
      star.innerHTML = STAR;
      star.className = 'star';
      if (star instanceof HTMLButtonElement) {
        star.type = 'button';
        star.setAttribute('aria-label', `${String(n)} out of ${String(max)}`);
        star.addEventListener('click', () => {
          this.value = n;
          this.dispatchEvent(
            new CustomEvent('change', { detail: { value: n }, bubbles: true, composed: true }),
          );
        });
      } else {
        star.setAttribute('aria-hidden', 'true');
      }
      this.#stars.append(star);
    }
  }
}

if (!customElements.get('vl-rating')) customElements.define('vl-rating', VlRating);

declare global {
  interface HTMLElementTagNameMap {
    'vl-rating': VlRating;
  }
}
