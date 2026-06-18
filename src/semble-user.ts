import { queryClient } from './api-client';
import { css, html, property, SembleElement, state, type PropertyValues, repeat } from './lit';
import { SembleCard } from '../web-extension/src/elements/semble-card';
import type { UrlCard, User } from './types';

export class SembleUser extends SembleElement {
  static override tagName = 'semble-user';

  static define(): void {
    SembleCard.define();
    super.define();
  }

  static override styles = css`
    :host {
      display: block;
      background-colors: #242424;
    }

    [part='cards'] {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      padding: 0;
      margin: 0;
      list-style-type: none;

      & a {
        text-decoration: none;
      }
    }
  `;

  @property({ type: String, reflect: true }) handle = '';

  @state() user: User | null = null;

  @state() cards: UrlCard[] = [];

  protected async willUpdate(changedProperties: PropertyValues<this>) {
    super.willUpdate(changedProperties);
    // TODO make more robust
    if (changedProperties.has('handle')) {
      this.user = null;
      this.cards = [];
      const [{ cards }, user] = await Promise.all([
        queryClient.getUserUrlCards({ identifier: this.handle }),
        queryClient.getUserProfile({ identifier: this.handle, includeStats: true }),
      ]);
      this.cards = cards;
      this.user = user;
    }
  }

  protected render(): unknown {
    return html` <h2 part="handle">${this.handle}</h2>
      <ul part="cards">
        ${repeat(
          this.cards,
          (card) => card.id,
          (card) =>
            html`<li>
              <a href="#">
                <semble-card url="${card.url}" .metadata="${card.cardContent}"></semble-card>
              </a>
            </li>`,
        )}
      </ul>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'semble-user': SembleUser;
  }
}
