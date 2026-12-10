const template = document.createElement('template');
template.innerHTML = `
  <style>
  :host { display: inline-flex; align-items: center; gap: 0.5rem; font-family: var(--acme-font); color: var(--acme-text); }
  .stars { display: inline-flex; gap: 0.125rem; }
  button, span.star {
    padding: 0; border: 0; background: none; font: inherit;
    font-size: 1.5rem; line-height: 1; color: var(--acme-border);
  }
  button { cursor: pointer; border-radius: 4px; }
  button:focus-visible { outline: 2px solid var(--acme-brand); outline-offset: 2px; }
  .star.on { color: var(--acme-star); }
  </style>
  <span class="stars" part="stars"></span><slot></slot>
`;

/**
 * A star rating that people can set, or a read-only score.
 *
 * @tag acme-rating
 * @summary Shows or sets a rating out of a number of stars.
 *
 * @slot - The label, shown after the stars.
 *
 * @fires change - Fired when the user picks a rating. `detail: { value: number }`.
 *
 * @csspart stars - The row of stars.
 *
 * @cssprop --acme-star - Color of a filled star.
 */
export class AcmeRating extends HTMLElement {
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

  #render(): void {
    const { value, max } = this;
    this.#stars.replaceChildren();
    if (this.readonly) {
      this.#stars.setAttribute('role', 'img');
      this.#stars.setAttribute('aria-label', `Rated ${String(value)} out of ${String(max)}`);
    } else {
      this.#stars.removeAttribute('role');
      this.#stars.removeAttribute('aria-label');
    }
    for (let n = 1; n <= max; n++) {
      const star = document.createElement(this.readonly ? 'span' : 'button');
      star.textContent = '★';
      star.className = n <= value ? 'star on' : 'star';
      if (star instanceof HTMLButtonElement) {
        star.type = 'button';
        star.setAttribute('aria-label', `${String(n)} out of ${String(max)}`);
        star.setAttribute('aria-pressed', String(n === value));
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

if (!customElements.get('acme-rating')) customElements.define('acme-rating', AcmeRating);

declare global {
  interface HTMLElementTagNameMap {
    'acme-rating': AcmeRating;
  }
}
