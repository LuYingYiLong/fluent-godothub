import { useAppSettings } from '@renderer/composables/useAppSettings'
import type { CatalogFeedOptions, CatalogFeedResponse } from '@shared/godothub-public'

export type { CatalogFeedOptions, CatalogFeedSortBy } from '@shared/godothub-public'

export function getCatalogFeed(options: CatalogFeedOptions): Promise<CatalogFeedResponse> {
  const locale = options.locale ?? useAppSettings().godothubLocale.value
  return window.api.catalog.getFeed({ ...options, locale })
}
