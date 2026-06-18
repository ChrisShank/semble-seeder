import { css, property, SembleElement, state, type PropertyValues } from './lit';
export class SembleCollection extends SembleElement {
  static override tagName = 'semble-collection';

  static override styles = css`
    :host {
    }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'semble-collection': SembleCollection;
  }
}
