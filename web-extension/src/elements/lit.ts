import { LitElement } from 'lit';

export * from 'lit';
export * from 'lit/decorators.js';
export * from 'lit/directives/repeat.js';
export * from 'lit/directives/if-defined.js';

export class SembleElement extends LitElement {
  /** Defines the name of the custom element, must include a hyphen or it will error out when defined.
   * Defaults to a kebab-case version of the PascalCase class name
   */
  static tagName = '';

  /** Defines the custom element with the global CustomElementRegistry, ignored if called more than once. Errors if no tagName is defined or it doesn't include a hyphen. */
  static define() {
    if (!this.tagName)
      this.tagName = this.name
        .replace(/([A-Z])/g, '-$1')
        .toLowerCase()
        .slice(1);

    if (customElements.get(this.tagName)) return;

    customElements.define(this.tagName, this);
  }
}
