import axios from 'axios'
import {
  workLikeBookmarkResponseSchema,
  workLikedResponseSchema,
  workBookmarkedResponseSchema
} from '../shared/godothub-interactions'
import type {
  WorkLikeBookmarkState,
  WorkLikedData,
  WorkBookmarkedData
} from '../shared/godothub-interactions'
import { getAccessToken, getAuthStatus } from './auth/session'
import {
  workDetailsRequestSchema,
  workDetailsResponseSchema
} from '../shared/godothub-work-details'
import type { WorkDetailsResponse } from '../shared/godothub-work-details'
import { userWorksOptionsSchema, userWorksResponseSchema } from '../shared/godothub-works'
import type { UserWorksOptions, UserWorksResponse } from '../shared/godothub-works'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

function requireAuthHeaders(): Record<string, string> {
  const token = getAccessToken()
  if (!token) throw new Error('No account is currently logged in')
  return { Authorization: token }
}

export async function getWorkDetails(
  canonicalPath: string,
  locale: string = 'zh'
): Promise<WorkDetailsResponse> {
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  const request = workDetailsRequestSchema.parse({ canonicalPath: normalizedPath, locale })
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id ?? null
  const headers = token ? { Authorization: token } : {}
  const { data } = await api.get<unknown>(`/api/store/resolve${request.canonicalPath}/detail`, {
    params: { locale: request.locale },
    headers
  })
  const details = workDetailsResponseSchema.parse(data)

  // 避免切换账号或退出登录后，旧权限结果被返回给当前页面
  if (
    (getAuthStatus().user?.id ?? null) !== userId ||
    Boolean(getAccessToken()) !== Boolean(token)
  ) {
    throw new Error('The authenticated user has changed')
  }

  void api
    .post(`/api/public/works/${encodeURIComponent(details.id)}/view`, undefined, { headers })
    .catch((error: unknown) => {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined
      console.warn('Failed to record work view', status ? `HTTP ${status}` : 'Request failed')
    })

  return details
}

export async function getUserWorks(options: UserWorksOptions = {}): Promise<UserWorksResponse> {
  const params = userWorksOptionsSchema.parse(options)
  const { data } = await api.get<unknown>('/api/user/collections/works/records', {
    params,
    headers: requireAuthHeaders()
  })

  return userWorksResponseSchema.parse(data)
}

export async function getLikeBookmarkState(
  workId: string,
  locale: string = 'zh'
): Promise<WorkLikeBookmarkState> {
  const token = getAccessToken()
  const { data } = await api.get<unknown>(
    `/api/public/works/${encodeURIComponent(workId)}/interactions`,
    {
      params: { locale },
      headers: token ? { Authorization: token } : {}
    }
  )
  return workLikeBookmarkResponseSchema.parse(data).data
}

export async function setLiked(workId: string, liked: boolean): Promise<WorkLikedData> {
  const path = `/api/works/${encodeURIComponent(workId)}/like`
  const config = { headers: requireAuthHeaders() }
  const { data } = liked
    ? await api.put<unknown>(path, undefined, config)
    : await api.delete<unknown>(path, config)

  return workLikedResponseSchema.parse(data).data
}

export async function setBookmarked(
  workId: string,
  bookmarked: boolean
): Promise<WorkBookmarkedData> {
  const path = `/api/works/${encodeURIComponent(workId)}/bookmark`
  const config = { headers: requireAuthHeaders() }
  const { data } = bookmarked
    ? await api.put<unknown>(path, undefined, config)
    : await api.delete<unknown>(path, config)

  return workBookmarkedResponseSchema.parse(data).data
}
