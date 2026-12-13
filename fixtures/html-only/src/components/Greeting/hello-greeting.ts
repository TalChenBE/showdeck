/** `<hello-greeting name="…">`: a Web Component with no framework. */
export class HelloGreeting extends HTMLElement {
  static observedAttributes = ['name'];

  connectedCallback(): void {
    this.render();
  }

  attributeChangedCallback(): void {
    this.render();
  }

  private render(): void {
    this.textContent = `Hello, ${this.getAttribute('name') ?? 'world'}!`;
  }
}

if (!customElements.get('hello-greeting')) customElements.define('hello-greeting', HelloGreeting);
