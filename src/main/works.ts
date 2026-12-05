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
import { getAccessToken } from './auth/session'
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
