import type { CatalogFeedOptions, CatalogFeedResponse } from '../godothub/public'

export interface CatalogApi {
  getFeed(options: CatalogFeedOptions): Promise<CatalogFeedResponse>
}
