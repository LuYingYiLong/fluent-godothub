import axios from 'axios'
import {
  catalogFeedResponseSchema,
  publicProfileIdentitySchema,
  publicUserResponseSchema,
  authorWorksResponseSchema,
  workDetailsResponseSchema,
  workRatingsResponseSchema,
  type CatalogFeedResponse,
  type WorkCategory,
  type WorkDetailsResponse,
  type WorkPlayHeartbeatResponse,
  type WorkPlaySession,
  type WorkRatingsResponse,
  type UserOnlineHeartbeatResponse
} from '@renderer/types/godothub'
import type { UserWorksOptions, UserWorksResponse } from '@renderer/types/godothub'
import type { PublicUserResponse, AuthorWorksResponse } from '@renderer/types/godothub'

export async function getPublicUser(identifier: string | number): Promise<PublicUserResponse> {
  const value = String(identifier).trim()
  if (!value) throw new Error('User identifier is required')

  let numberId = value
  if (!/^\d+$/.test(value)) {
    const { data } = await axios.get<unknown>(`/api/store/profiles/${encodeURIComponent(value)}`)
    numberId = String(publicProfileIdentitySchema.parse(data).numberId)
  }

  const { data } = await axios.get<unknown>(`/api/public/users/${encodeURIComponent(numberId)}`)
  return publicUserResponseSchema.parse(data)
}

export interface AuthorWorksOptions {
  authorNumberId: number
  locale?: string
  limit?: number
  cursor?: string
}

export async function getAuthorWorks({
  authorNumberId,
  locale = 'zh',
  limit = 100,
  cursor
}: AuthorWorksOptions): Promise<AuthorWorksResponse> {
  const { data } = await axios.get<unknown>('/api/public/works/feed', {
    params: { authorNumberId, locale, limit, cursor, sortBy: 'latest_published' }
  })
  return authorWorksResponseSchema.parse(data)
}

export async function getUserWorks(options: UserWorksOptions = {}): Promise<UserWorksResponse> {
  return window.api.work.getUserWorks(options)
}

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
  // 对象解构并重命名
  const { data: raw } = await axios.get<unknown>(`/api/store/resolve${normalizedPath}/detail`, {
    params: { locale }
  })

  const details = workDetailsResponseSchema.parse(raw)

  // 记录一次浏览，返回值直接丢弃
  void axios
    .post(`/api/public/works/${details.id}/view`)
    .catch((error: unknown) => console.warn('Failed to record work view', error))

  return details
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

export async function getWorkPlaySession(canonicalPath: string): Promise<WorkPlaySession> {
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  return window.api.play.getSession(normalizedPath)
}

export async function sendWorkPlayHeartbeat(
  workId: string,
  playSessionId: string
): Promise<WorkPlayHeartbeatResponse> {
  return window.api.play.sendWorkHeartbeat(workId, playSessionId)
}

export async function sendUserOnlineHeartbeat(
  sessionId: string
): Promise<UserOnlineHeartbeatResponse | null> {
  return window.api.play.sendUserHeartbeat(sessionId)
}
