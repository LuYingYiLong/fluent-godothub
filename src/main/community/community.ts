import axios from 'axios'
import { randomUUID } from 'node:crypto'
import {
  communityMediaIdSchema,
  communityMediaResponseSchema,
  communityMediaUploadRequestSchema,
  communityMediaVariantNameSchema,
  communityRawResponseSchema,
  createWorkRatingRequestSchema,
  createWorkRatingResponseSchema,
  deleteWorkRatingResponseSchema,
  workRatingIdSchema
} from '@shared/godothub/community'
import type {
  CommunityMedia,
  CommunityMediaUploadRequest,
  CommunityMediaUploadResponse,
  CommunityMediaVariantAccessResponse,
  CreateWorkRatingRequest,
  CreateWorkRatingResponse,
  DeleteWorkRatingResponse
} from '@shared/godothub/community'
import { assertAuthRevision, getAccessToken, getAuthRevision, getAuthStatus } from '../auth/session'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 30_000,
  headers: { Accept: 'application/json' }
})

interface AuthContext {
  token: string
  userId: string
  revision: number
}

function requireAuthContext(): AuthContext {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  if (!token || !userId) throw new Error('No account is currently logged in')
  return { token, userId, revision: getAuthRevision() }
}

function assertAuthContext(context: AuthContext): void {
  assertAuthRevision(context.revision)
  if (getAuthStatus().user?.id !== context.userId) {
    throw new Error('The authenticated user has changed')
  }
}

function getAuthHeaders(context: AuthContext): Record<string, string> {
  return { Authorization: context.token }
}

function getRawResponse(data: unknown): CommunityMediaUploadResponse {
  return communityRawResponseSchema.parse(data)
}

export async function createWorkRating(
  input: CreateWorkRatingRequest
): Promise<CreateWorkRatingResponse> {
  const request = createWorkRatingRequestSchema.parse(input)
  const auth = requireAuthContext()
  const { data } = await api.post<unknown>(
    `/api/works/${encodeURIComponent(request.workId)}/ratings`,
    {
      title: request.title,
      markdown: request.markdown,
      rating: request.rating,
      source_language: request.sourceLanguage,
      media_asset_ids: request.mediaAssetIds
    },
    {
      headers: {
        ...getAuthHeaders(auth),
        'Idempotency-Key': randomUUID()
      }
    }
  )
  assertAuthContext(auth)
  return createWorkRatingResponseSchema.parse(data)
}

export async function deleteWorkRating(ratingId: string): Promise<DeleteWorkRatingResponse> {
  const id = workRatingIdSchema.parse(ratingId)
  const auth = requireAuthContext()
  const { data } = await api.delete<unknown>(`/api/work-ratings/${encodeURIComponent(id)}`, {
    headers: getAuthHeaders(auth)
  })
  assertAuthContext(auth)
  return deleteWorkRatingResponseSchema.parse(data)
}

export async function createMediaUpload(
  input: CommunityMediaUploadRequest
): Promise<CommunityMediaUploadResponse> {
  const request = communityMediaUploadRequestSchema.parse(input)
  const auth = requireAuthContext()
  const { data } = await api.post<unknown>('/api/community/media/uploads', request, {
    headers: getAuthHeaders(auth)
  })
  assertAuthContext(auth)
  return getRawResponse(data)
}

export async function finalizeMediaUpload(uploadId: string): Promise<CommunityMediaUploadResponse> {
  const id = communityMediaIdSchema.parse(uploadId)
  const auth = requireAuthContext()
  const { data } = await api.post<unknown>(
    `/api/community/media/uploads/${encodeURIComponent(id)}/finalize`,
    undefined,
    {
      headers: {
        ...getAuthHeaders(auth),
        'Content-Type': 'application/json'
      }
    }
  )
  assertAuthContext(auth)
  return getRawResponse(data)
}

export async function getCommunityMedia(mediaId: string): Promise<CommunityMedia> {
  const id = communityMediaIdSchema.parse(mediaId)
  const auth = requireAuthContext()
  const { data } = await api.get<unknown>(`/api/community/media/${encodeURIComponent(id)}`, {
    headers: getAuthHeaders(auth)
  })
  assertAuthContext(auth)
  return communityMediaResponseSchema.parse(data).data
}

export async function getCommunityMediaVariantAccess(
  mediaId: string,
  variant: string
): Promise<CommunityMediaVariantAccessResponse> {
  const id = communityMediaIdSchema.parse(mediaId)
  const variantName = communityMediaVariantNameSchema.parse(variant)
  const auth = requireAuthContext()
  const { data } = await api.get<unknown>(
    `/api/community/media/${encodeURIComponent(id)}/variants/${encodeURIComponent(variantName)}/access`,
    { headers: getAuthHeaders(auth) }
  )
  assertAuthContext(auth)
  return communityRawResponseSchema.parse(data)
}
