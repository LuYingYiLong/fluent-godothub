import axios from 'axios'
import {
  communityMapResponseSchema,
  type CommunityMapResponse
} from '@renderer/types/community-map'
import {
  workPlayAccessSchema,
  workPlaySessionResultSchema,
  workPurchaseResultSchema,
  type WorkPlayAccess,
  type WorkPlayFailure,
  type WorkPurchaseOptions,
  type WorkPurchaseResult
} from '../../../shared/godothub-play'
import {
  catalogFeedResponseSchema,
  publicProfileIdentitySchema,
  publicUserResponseSchema,
  authorWorksResponseSchema,
  workRatingsResponseSchema,
  type CatalogFeedResponse,
  type WorkCategory,
  type WorkDetailsResponse,
  type WorkPlayHeartbeatResponse,
  type WorkPlaySession,
  type WorkRatingsResponse
} from '@renderer/types/godothub'
import type { UserWorksOptions, UserWorksResponse, WorkPlayOptions } from '@renderer/types/godothub'
import type { PublicUserResponse, AuthorWorksResponse } from '@renderer/types/godothub'
import type {
  WorkReleasesResponse,
  CatalogWorkDetailsResponse,
  CatalogWorkVersionsResponse
} from '@renderer/types/godothub'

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

export type CatalogFeedSortBy = 'default' | 'popular' | 'latest_published' | 'recent_updated'

export async function getCommunityMap(
  country?: string,
  signal?: AbortSignal
): Promise<CommunityMapResponse> {
  if (country && !/^[A-Z]{2}$/.test(country)) throw new Error('Invalid country code')
  const { data } = await axios.get<unknown>('/api/public/community-map', {
    params: country ? { country } : undefined,
    signal
  })
  const response = communityMapResponseSchema.parse(data)
  if (country && (response.country !== country || !response.subdivisions)) {
    throw new Error('Community map country response does not match the request')
  }
  return response
}

export interface CatalogFeedOptions {
  category: WorkCategory
  limit: number
  sortBy: CatalogFeedSortBy
  locale?: string
  playable?: boolean
  cursor?: string
  keyword?: string
}

export async function getCatalogFeed({
  locale = 'zh',
  keyword,
  ...options
}: CatalogFeedOptions): Promise<CatalogFeedResponse> {
  const { data } = await axios.get<unknown>('/api/public/catalog/feed', {
    params: { ...options, locale, keyword: keyword?.trim() || undefined }
  })

  return catalogFeedResponseSchema.parse(data)
}

export async function getWorkDetails(
  canonicalPath: string,
  locale: string = 'zh'
): Promise<WorkDetailsResponse> {
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  return window.api.work.getDetails(normalizedPath, locale)
}

export async function getWorkReleases(
  canonicalPath: string,
  locale: string = 'zh'
): Promise<WorkReleasesResponse> {
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  return window.api.work.getReleases(normalizedPath, locale)
}

export async function getCatalogWorkDetails(
  canonicalPath: string,
  locale: string = 'zh'
): Promise<CatalogWorkDetailsResponse> {
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  return window.api.work.getCatalogDetails(normalizedPath, locale)
}

export async function getCatalogWorkVersions(
  canonicalPath: string,
  locale: string = 'zh'
): Promise<CatalogWorkVersionsResponse> {
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  return window.api.work.getCatalogVersions(normalizedPath, locale)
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

export async function getWorkPlaySession(
  canonicalPath: string,
  options: WorkPlayOptions = {}
): Promise<WorkPlaySession> {
  const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  const response = workPlaySessionResultSchema.parse(
    await window.api.play.getSession(normalizedPath, options)
  )
  if (!response.success) throw new WorkPlayError(response)
  return response.session
}

export class WorkPlayError extends Error {
  constructor(readonly response: WorkPlayFailure) {
    super(response.message || response.code)
    this.name = 'WorkPlayError'
  }
}

export async function getWorkPlayAccess(
  canonicalPath: string,
  locale = 'zh'
): Promise<WorkPlayAccess> {
  return workPlayAccessSchema.parse(await window.api.play.getAccess(canonicalPath, locale))
}

export async function purchaseWork(
  canonicalPath: string,
  options: WorkPurchaseOptions,
  locale = 'zh'
): Promise<WorkPurchaseResult> {
  return workPurchaseResultSchema.parse(
    await window.api.play.purchase(canonicalPath, options, locale)
  )
}

export async function sendWorkPlayHeartbeat(
  workId: string,
  playSessionId: string
): Promise<WorkPlayHeartbeatResponse> {
  return window.api.play.sendWorkHeartbeat(workId, playSessionId)
}
