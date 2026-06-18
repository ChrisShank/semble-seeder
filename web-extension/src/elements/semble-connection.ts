import { type Connections, type Connection, sembleClient } from './api.js';
import { css, property, SembleElement, state, html, nothing, type PropertyValues, repeat } from './lit.js';

export type ConnectionFilter = (connection: Connection, isSource: boolean) => boolean;

export class SembleConnections extends SembleElement {
  static override tagName = 'semble-connections';

  static override styles = css`
    :host {
      display: flex;
      flex-direction: row;
      flex-wrap: nowrap;
      overflow: scroll;
      gap: 10px;
      box-sizing: border-box;
    }

    semble-connection {
      height: 100%;

      ::part(card) {
        width: 250px;
      }
    }
  `;

  @property({ type: String, reflect: true }) url = '';

  @state() data: Connections = [];

  @state() filter: ConnectionFilter | null = null;

  override async willUpdate(changedProperties: PropertyValues<this>) {
    super.willUpdate(changedProperties);

    if (changedProperties.has('url')) {
      this.data = [];
      const { status, body } = await sembleClient.connections.connectionsForUrl({ query: { url: this.url } });
      if (status === 200) {
        this.data = body.connections;
      }
    }
  }

  protected override render(): unknown {
    const filteredData = this.filter === null ? this.data : this.data.filter((i) => this.filter!(i, this.url === i.source.url));
    return repeat(
      filteredData,
      (c) => c.connection.id,
      (c) => {
        const isSource = this.url === c.source.url;
        const hide = isSource ? 'source' : 'target';
        return html`<semble-connection part="connection" .data="${c}" .hide="${hide}"></semble-connection>`;
      },
    );
  }
}

export class SembleConnection extends SembleElement {
  static override tagName = 'semble-connection';

  static override styles = css`
    * {
      box-sizing: border-box;
    }

    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
    }

    semble-card {
      flex: 1;
      overflow: hidden;

      &::part(type) {
        display: none;
      }
    }

    [part='type'] {
      font-size: 0.875rem;
      color: #d3f9d8;
      background: #48594b;
      text-align: center;
      color: white;
      padding: 0.25rem 0.5rem;
      border-radius: 62.5rem;
      overflow: hidden;
      width: fit-content;
      letter-spacing: 0.25px;
      text-transform: uppercase;
      text-box-trim: trim-both;
      text-box-edge: cap alphabetic;
      white-space: nowrap;
    }
  `;

  @property({ type: String, reflect: true }) identifier = '';

  @property({ type: String, reflect: true }) hide: 'source' | 'target' | '' = '';

  @state() data: Connection | null = null;

  override render(): unknown {
    if (this.data === null) return nothing;

    const { connection, source, target } = this.data;
    const type = (connection.type || 'RELATED').replaceAll('_', ' ');

    return html`
      ${this.hide === 'source' ? nothing : html`<semble-card part="card source" .metadata="${source.metadata}"></semble-card>`}
      ${this.hide === 'target' ? nothing : html`<semble-card part="card target" .metadata="${target.metadata}"></semble-card>`}
      <div part="type">${type}</div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'semble-connection': SembleConnection;
    'semble-connections': SembleConnections;
  }
}
