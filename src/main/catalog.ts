import axios from 'axios'
import { catalogFeedOptionsSchema, catalogFeedResponseSchema } from '@shared/godothub-public'
import type { CatalogFeedOptions, CatalogFeedResponse } from '@shared/godothub-public'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

export async function getCatalogFeed(input: CatalogFeedOptions): Promise<CatalogFeedResponse> {
  const options = catalogFeedOptionsSchema.parse(input)
  const { data } = await api.get<unknown>('/api/public/catalog/feed', {
    params: {
      ...options,
      locale: options.locale === 'en' ? undefined : options.locale,
      keyword: options.keyword || undefined
    }
  })

  return catalogFeedResponseSchema.parse(data)
}
