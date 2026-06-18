import { css, property, SembleElement, state, type PropertyValues } from './lit';
export class SembleURL extends SembleElement {
  static override tagName = 'semble-url';

  static override styles = css`
    :host {
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'semble-url': SembleURL;
  }
}
