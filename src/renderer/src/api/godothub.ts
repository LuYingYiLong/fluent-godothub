import axios from 'axios'
import {
  catalogFeedResponseSchema,
  workDetailsResponseSchema,
  workRatingsResponseSchema,
  type CatalogFeedResponse,
  type WorkCategory,
  type WorkDetailsResponse,
  type WorkRatingsResponse
} from '@renderer/types/godothub'

export type CatalogFeedSortBy = 'latest_published' | 'popular'

export interface CatalogFeedOptions {
  category: WorkCategory
  limit: number
  sortBy: CatalogFeedSortBy
  locale?: string
  playable?: boolean
}

export async function getCatalogFeed({
  locale = 'zh',
  ...options
}: CatalogFeedOptions): Promise<CatalogFeedResponse> {
  const { data } = await axios.get<unknown>('/api/public/catalog/feed', {
    params: { ...options, locale }
  })

  return catalogFeedResponseSchema.parse(data)
}

export async function getWorkDetails(
  canonicalPath: string,
  locale: string = 'zh'
): Promise<WorkDetailsResponse> {
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  const { data } = await axios.get<unknown>(`/api/store/resolve${normalizedPath}/detail`, {
    params: { locale }
  })

  return workDetailsResponseSchema.parse(data)
}

export async function getWorkRatings(
  workId: string,
  locale: string = 'zh',
  cursor?: string
): Promise<WorkRatingsResponse> {
  const { data } = await axios.get<unknown>(
    `/api/public/works/${encodeURIComponent(workId)}/ratings`,
    { params: { locale, cursor } }
  )

  return workRatingsResponseSchema.parse(data)
}
