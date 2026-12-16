import axios from 'axios'
import { randomUUID } from 'node:crypto'
import type { ZodType } from 'zod'
import {
  workLikeBookmarkResponseSchema,
  workLikedResponseSchema,
  workBookmarkedResponseSchema
} from '@shared/godothub/interactions'
import type {
  WorkLikeBookmarkState,
  WorkLikedData,
  WorkBookmarkedData
} from '@shared/godothub/interactions'
import { assertAuthRevision, getAccessToken, getAuthRevision, getAuthStatus } from '../auth/session'
import {
  workDetailsRequestSchema,
  workDetailsResponseSchema,
  workReleasesResponseSchema
} from '@shared/godothub/work-details'
import type { WorkDetailsResponse, WorkReleasesResponse } from '@shared/godothub/work-details'
import {
  catalogWorkRequestSchema,
  catalogWorkDetailsResponseSchema,
  catalogWorkVersionsResponseSchema
} from '@shared/godot/catalog'
import type { CatalogWorkDetailsResponse, CatalogWorkVersionsResponse } from '@shared/godot/catalog'
import {
  savedWorksOptionsSchema,
  savedWorksResponseSchema,
  userWorksOptionsSchema,
  userWorksResponseSchema
} from '@shared/godothub/works'
import type {
  SavedWorksOptions,
  SavedWorksResponse,
  UserWorksOptions,
  UserWorksResponse
} from '@shared/godothub/works'
import { workRatingsOptionsSchema, workRatingsResponseSchema } from '@shared/godothub/public'
import type { WorkRatingsOptions, WorkRatingsResponse } from '@shared/godothub/public'
import {
  createWorkDownloadRequestSchema,
  workDownloadResponseSchema,
  workDownloadVersionsResponseSchema,
  type CreateWorkDownloadRequest,
  type WorkDownloadResponse,
  type WorkDownloadVersionsResponse
} from '@shared/godothub/work-download'

const downloadClientId = randomUUID()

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

async function getAuthenticatedWorkResponse<T>(
  endpoint: string,
  locale: string,
  schema: ZodType<T>,
  query: Record<string, string | undefined> = {}
): Promise<{ response: T; headers: Record<string, string> }> {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  if (!token || !userId) throw new Error('No account is currently logged in')

  const headers = { Authorization: token }
  const { data } = await api.get<unknown>(endpoint, {
    params: { locale: locale === 'en' ? undefined : locale, ...query },
    headers
  })
  const response = schema.parse(data)

  // 避免切换账号或退出登录后，旧权限结果被返回给当前页面
  if (!getAccessToken() || getAuthStatus().user?.id !== userId) {
    throw new Error('The authenticated user has changed')
  }

  return { response, headers }
}

function recordWorkView(workId: string, headers: Record<string, string>): void {
  void api
    .post(`/api/public/works/${encodeURIComponent(workId)}/view`, undefined, { headers })
    .catch((error: unknown) => {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined
      console.warn('Failed to record work view', status ? `HTTP ${status}` : 'Request failed')
    })
}

export async function getWorkDetails(
  canonicalPath: string,
  locale: string = 'en'
): Promise<WorkDetailsResponse> {
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  const request = workDetailsRequestSchema.parse({ canonicalPath: normalizedPath, locale })
  const { response, headers } = await getAuthenticatedWorkResponse(
    `/api/store/resolve${request.canonicalPath}/detail`,
    request.locale,
    workDetailsResponseSchema
  )
  recordWorkView(response.id, headers)
  return response
}

export async function getWorkReleases(
  canonicalPath: string,
  locale: string = 'en'
): Promise<WorkReleasesResponse> {
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  const request = workDetailsRequestSchema.parse({ canonicalPath: normalizedPath, locale })
  const { response } = await getAuthenticatedWorkResponse(
    `/api/store/resolve${request.canonicalPath}/releases`,
    request.locale,
    workReleasesResponseSchema
  )
  return response
}

export async function getWorkDownloadVersions(
  canonicalPath: string,
  locale: string = 'en'
): Promise<WorkDownloadVersionsResponse> {
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  const request = workDetailsRequestSchema.parse({ canonicalPath: normalizedPath, locale })
  const { response } = await getAuthenticatedWorkResponse(
    `/api/store/resolve${request.canonicalPath}/versions`,
    request.locale,
    workDownloadVersionsResponseSchema
  )
  return response
}

function getWorkDownloadEndpoint(request: CreateWorkDownloadRequest): string {
  if (request.source === 'godothub') {
    const parsed = workDetailsRequestSchema.parse(request)
    return `/api/store/resolve${parsed.canonicalPath}`
  }

  const parsed = catalogWorkRequestSchema.parse(request)
  return `/api/store/catalog${parsed.canonicalPath.slice('/asset'.length)}`
}

export async function requestWorkDownload(
  input: CreateWorkDownloadRequest
): Promise<WorkDownloadResponse> {
  const request = createWorkDownloadRequestSchema.parse(input)
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  const authRevision = getAuthRevision()
  if (!token || !userId) throw new Error('login_required')

  const { data } = await api.post<unknown>(
    `${getWorkDownloadEndpoint(request)}/download`,
    {
      downloadOptionId: request.downloadOptionId,
      idempotencyKey: request.idempotencyKey,
      ...(request.freeOnly === true ? { freeOnly: true } : {})
    },
    {
      params: { locale: request.locale === 'en' ? undefined : request.locale },
      headers: {
        Authorization: token,
        'X-Download-Client': downloadClientId
      }
    }
  )

  assertAuthRevision(authRevision)
  if (getAuthStatus().user?.id !== userId) throw new Error('account_changed')
  return workDownloadResponseSchema.parse(data)
}

export async function getCatalogWorkDetails(
  canonicalPath: string,
  locale: string = 'en'
): Promise<CatalogWorkDetailsResponse> {
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  const request = catalogWorkRequestSchema.parse({ canonicalPath: normalizedPath, locale })
  const path = request.canonicalPath.slice('/asset'.length)
  const { response, headers } = await getAuthenticatedWorkResponse(
    `/api/store/catalog${path}/detail`,
    request.locale,
    catalogWorkDetailsResponseSchema
  )
  recordWorkView(response.id, headers)
  return response
}

export async function getCatalogWorkVersions(
  canonicalPath: string,
  locale: string = 'en'
): Promise<CatalogWorkVersionsResponse> {
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  const request = catalogWorkRequestSchema.parse({ canonicalPath: normalizedPath, locale })
  const path = request.canonicalPath.slice('/asset'.length)
  const { response } = await getAuthenticatedWorkResponse(
    `/api/store/catalog${path}/versions`,
    request.locale,
    catalogWorkVersionsResponseSchema
  )
  return response
}

export async function getUserWorks(options: UserWorksOptions = {}): Promise<UserWorksResponse> {
  const params = userWorksOptionsSchema.parse(options)
  const { data } = await api.get<unknown>('/api/user/collections/works/records', {
    params,
    headers: requireAuthHeaders()
  })

  return userWorksResponseSchema.parse(data)
}

export async function getSavedWorks(input: SavedWorksOptions = {}): Promise<SavedWorksResponse> {
  const options = savedWorksOptionsSchema.parse(input)
  const { response } = await getAuthenticatedWorkResponse(
    '/api/user/saved-works',
    options.locale,
    savedWorksResponseSchema,
    { cursor: options.cursor || undefined }
  )
  return response
}

export async function getWorkRatings(input: WorkRatingsOptions): Promise<WorkRatingsResponse> {
  const options = workRatingsOptionsSchema.parse(input)
  const authRevision = getAuthRevision()
  const token = getAccessToken()
  const { data } = await api.get<unknown>(
    `/api/public/works/${encodeURIComponent(options.workId)}/ratings`,
    {
      params: {
        locale: options.locale === 'en' ? undefined : options.locale,
        cursor: options.cursor
      },
      headers: token ? { Authorization: token } : {}
    }
  )

  assertAuthRevision(authRevision)
  return workRatingsResponseSchema.parse(data)
}

export async function getLikeBookmarkState(
  workId: string,
  locale: string = 'en'
): Promise<WorkLikeBookmarkState> {
  const token = getAccessToken()
  const { data } = await api.get<unknown>(
    `/api/public/works/${encodeURIComponent(workId)}/interactions`,
    {
      params: { locale: locale === 'en' ? undefined : locale },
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
