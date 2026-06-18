import { createSembleClient, type contract } from '@semble.so/api';
import * as z from 'zod';

export const sembleClient: ReturnType<typeof createSembleClient> = createSembleClient({
  apiKey: '',
});

type CardMetadataPayload = z.infer<(typeof contract.cards.urlMetadata.responses)[200]>;
export type UrlMetadata = CardMetadataPayload['metadata'];
export type UrlStats = NonNullable<CardMetadataPayload['stats']>;
export type UrlStatus = z.infer<(typeof contract.cards.urlLibraryStatus.responses)[200]>['card'];

export type Connections = z.infer<(typeof contract.connections.connectionsForUrl.responses)[200]>['connections'];
export type Connection = Connections[number];
