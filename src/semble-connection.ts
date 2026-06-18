import { css, property, SembleElement, state, html, nothing } from './lit';
import * as S from '@semble.so/api';
import * as z from 'zod';

type SembleConnectionsPayload = z.infer<(typeof S.contract.connections.connectionsForUrl.responses)[200]>['connections'];
type SembleConnectionPayload = SembleConnectionsPayload[number];

export class SembleConnection extends SembleElement {
  static override tagName = 'semble-collection';

  static override styles = css`
    :host {
      display: block;
    }
  `;

  @property({ type: String, reflect: true }) id = '';

  @state() data: SembleConnectionPayload | null = null;

  protected render(): unknown {
    if (this.data === null) return nothing;

    const { connection, source, target } = this.data;
    return html`
      <semble-card part="source" .metadata="${source}">
        <div part="connection"></div>
        <!--<semble-card part="target" .metadata="${target}">-->
      </semble-card>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'semble-connection': SembleConnection;
  }
}
