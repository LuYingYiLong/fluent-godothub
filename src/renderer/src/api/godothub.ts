import axios from 'axios'
import {
  catalogFeedResponseSchema,
  userOnlineHeartbeatResponseSchema,
  workPlayHeartbeatResponseSchema,
  workPlaySessionSchema,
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
  const { data } = await axios.get<unknown>(`/api/store/resolve${normalizedPath}/play`, {
    params: { free_only: 1, client_type: 'web' }
  })

  return workPlaySessionSchema.parse(data)
}

export async function sendWorkPlayHeartbeat(
  workId: string,
  playSessionId: string
): Promise<WorkPlayHeartbeatResponse> {
  const { data } = await axios.post<unknown>(
    `/api/collections/works/heartbeat/records/${encodeURIComponent(workId)}`,
    { play_session_id: playSessionId }
  )

  return workPlayHeartbeatResponseSchema.parse(data)
}

export async function sendUserOnlineHeartbeat(
  sessionId: string,
  clientType: 'Web' = 'Web'
): Promise<UserOnlineHeartbeatResponse> {
  const { data } = await axios.post<unknown>('/api/user/online-heartbeat', {
    client_type: clientType,
    session_id: sessionId
  })

  return userOnlineHeartbeatResponseSchema.parse(data)
}
