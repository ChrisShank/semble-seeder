import { sembleClient, type UrlMetadata, type UrlStats } from './api';
import { css, html, nothing, property, SembleElement, state, type PropertyValues } from './lit';

export class SembleCard extends SembleElement {
  static override tagName = 'semble-card';

  static override styles = css`
    :host {
      color: white;
      display: block;
      padding: 0.75rem;
      border: 0.0625rem solid #424242;
      background: rgb(46, 46, 46, 0.8);
      border-radius: 1rem;
      width: 300px;
      box-sizing: border-box;
    }

    [part='type'] {
      display: inline-block;
      background: #82c91e;
      padding: 0.375rem;
      text-align: center;
      text-box-trim: trim-both;
      text-box-edge: cap alphabetic;
      font-size: 0.5625rem;
      text-transform: uppercase;
      letter-spacing: 0.015625rem;
      border-radius: 62.5rem;
    }

    [part='link'] {
      font-size: 0.75rem;
      color: #ced4da;
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }

    :host([active-link]) [part='link'] {
      color: #4cbdef;
      font-weight: bold;
      text-decoration: underline;

      &::after {
        content: '⎋';
        color: grey;
        display: inline-block;
        font-size: 70%;
        padding: 1px;
        text-decoration: none;
        rotate: 90deg;
        vertical-align: middle;
      }
    }

    [part='title'] {
      margin: 0;
      font-weight: bold;
      font-size: 1rem;
      line-height: 1.3;
      text-overflow: ellipsis;
      overflow: hidden;
      white-space: nowrap;
    }

    [part='description'] {
      margin: 0.5rem 0 0;
      color: #ced4da;
      -webkit-line-clamp: 3;
      display: -webkit-box;
      -webkit-box-orient: vertical;
      overflow: hidden;
      font-size: 0.75rem;
    }
  `;

  @property({ type: String, reflect: true }) url = '';

  #url: URL | null = null;

  @state() metadata: UrlMetadata | null = null;

  @state() stats: UrlStats | null = null;

  // @state() card: UrlCard | null = null;

  override async willUpdate(changedProperties: PropertyValues<this>) {
    super.willUpdate(changedProperties);

    if (changedProperties.has('url') && this.url !== '') {
      this.metadata = null;
      this.stats = null;

      const { status, body } = await sembleClient.cards.urlMetadata({ query: { url: this.url, includeStats: true } });

      if (status === 200) {
        this.metadata = body.metadata;
        this.stats = body.stats || null;
      }
    }

    if (changedProperties.has('metadata') && this.metadata !== null) {
      this.#url = URL.parse(this.metadata.url);
    }
  }

  override render() {
    const metadata = this.metadata;

    if (metadata === null || this.#url === null) return nothing;

    return html`
      ${metadata.type === undefined ? nothing : html`<div part="type">${metadata.type}</div>`}
      <a part="link" href="${this.#url.toString()}" target="_blank">${this.#url.host}</a>
      <h2 part="title">${metadata.title}</h2>
      <p part="description">${metadata.description}</p>
      <!--<img part="img" href="${metadata.imageUrl}" />-->
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'semble-card': SembleCard;
  }
}
