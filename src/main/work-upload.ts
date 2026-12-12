import axios from 'axios'
import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import {
  developerTermsResponseSchema,
  workResourceClassificationsResponseSchema,
  workUploadTagsResponseSchema
} from '@shared/godothub-work-upload'
import type {
  DeveloperTermsResponse,
  WorkResourceClassificationsResponse,
  WorkUploadTagsResponse
} from '@shared/godothub-work-upload'
import {
  createWorkSubmissionResponseSchema,
  saveWorkSubmissionRequestSchema,
  workSubmissionDetailsResponseSchema,
  workIdSchema,
  workVersionHistoryOptionsSchema,
  workVersionHistoryResponseSchema,
  workSubmissionSchema,
  workStoreIdentifierRequestSchema,
  workStoreIdentifierResponseSchema,
  workSubmissionAssetLookupResponseSchema,
  workSubmissionAssetSchema,
  workUploadAssetIpcRequestSchema
} from '@shared/godothub-work-submission'
import type {
  CreateWorkSubmissionResponse,
  SaveWorkSubmissionRequest,
  WorkSubmission,
  WorkSubmissionDetailsResponse,
  WorkSubmissionAsset,
  WorkStoreIdentifierRequest,
  WorkStoreIdentifierResponse,
  WorkVersionHistoryOptions,
  WorkVersionHistoryResponse
} from '@shared/godothub-work-submission'
import {
  assertAuthRevision,
  getAccessToken,
  getAuthRevision,
  getAuthStatus,
  onAuthSessionInvalidated
} from './auth/session'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

const uploadTimeout = 345_000
const uploadRequestIds = new Map<string, string>()

onAuthSessionInvalidated(() => uploadRequestIds.clear())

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

async function getUploadSha256(
  input: ReturnType<typeof workUploadAssetIpcRequestSchema.parse>
): Promise<string> {
  if (input.bytes) {
    if (input.bytes.byteLength !== input.size) throw new Error('Upload file size changed')
    return createHash('sha256').update(input.bytes).digest('hex')
  }

  const path = input.filePath
  if (!path) throw new Error('Upload file path is missing')
  const before = await stat(path)
  if (!before.isFile() || before.size !== input.size) throw new Error('Upload file size changed')

  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer)

  const after = await stat(path)
  if (after.size !== before.size || after.mtimeMs !== before.mtimeMs) {
    throw new Error('Upload file changed while it was being read')
  }
  return hash.digest('hex')
}

function getUploadRequestId(
  input: ReturnType<typeof workUploadAssetIpcRequestSchema.parse>,
  sha256: string
): { requestId: string; cacheKey: string } {
  const cacheKey = `${input.submissionId}:${input.role}:${input.fileName}:${sha256}`
  const suppliedId = input.requestId
    ? input.requestId.startsWith('upload_')
      ? input.requestId
      : `upload_${input.requestId}`
    : undefined
  const requestId = suppliedId ?? uploadRequestIds.get(cacheKey) ?? `upload_${randomUUID()}`
  uploadRequestIds.set(cacheKey, requestId)
  return { requestId, cacheKey }
}

export async function getWorkUploadTags(): Promise<WorkUploadTagsResponse> {
  const { data } = await api.get<unknown>('/api/collections/tags/records', {
    params: {
      page: 1,
      perPage: 500,
      filter: 'active != false',
      sort: 'sort_order,name'
    }
  })

  return workUploadTagsResponseSchema.parse(data)
}

export async function getWorkResourceClassifications(): Promise<WorkResourceClassificationsResponse> {
  const { data } = await api.get<unknown>('/api/collections/resource_classifications/records', {
    params: {
      page: 1,
      perPage: 300,
      sort: 'resource_type,sort_order,name'
    }
  })

  return workResourceClassificationsResponseSchema.parse(data)
}

export async function getDeveloperTerms(): Promise<DeveloperTermsResponse> {
  const { data } = await api.get<unknown>('/api/collections/terms/records', {
    params: {
      page: 1,
      perPage: 1,
      filter: "(active=true) && (title='开发者协议与内容规范')",
      sort: '-created'
    }
  })

  return developerTermsResponseSchema.parse(data)
}

export async function createWorkSubmission(): Promise<CreateWorkSubmissionResponse> {
  const auth = requireAuthContext()
  const { data } = await api.post<unknown>('/api/work-submissions', undefined, {
    headers: { ...getAuthHeaders(auth), 'Content-Type': 'application/json' }
  })
  assertAuthContext(auth)
  return createWorkSubmissionResponseSchema.parse(data)
}

export async function getWorkSubmission(workId: string): Promise<WorkSubmissionDetailsResponse> {
  const id = workIdSchema.parse(workId)
  const auth = requireAuthContext()
  const { data } = await api.get<unknown>(`/api/works/${encodeURIComponent(id)}/submission`, {
    headers: getAuthHeaders(auth)
  })
  assertAuthContext(auth)
  return workSubmissionDetailsResponseSchema.parse(data)
}

export async function getWorkVersionHistory(
  input: WorkVersionHistoryOptions
): Promise<WorkVersionHistoryResponse> {
  const request = workVersionHistoryOptionsSchema.parse(input)
  const auth = requireAuthContext()
  const { data } = await api.get<unknown>('/api/collections/works_versions_history/records', {
    params: {
      page: request.page,
      perPage: request.perPage,
      filter: `work = '${request.workId}'`,
      sort: '-created'
    },
    headers: getAuthHeaders(auth)
  })
  assertAuthContext(auth)
  return workVersionHistoryResponseSchema.parse(data)
}

export async function getWorkStoreIdentifier(workId: string): Promise<WorkStoreIdentifierResponse> {
  const id = workIdSchema.parse(workId)
  const auth = requireAuthContext()
  const { data } = await api.get<unknown>(
    `/api/works/${encodeURIComponent(id)}/store-identifier`,
    { headers: getAuthHeaders(auth) }
  )
  assertAuthContext(auth)
  return workStoreIdentifierResponseSchema.parse(data)
}

export async function setWorkStoreIdentifier(
  input: WorkStoreIdentifierRequest
): Promise<WorkStoreIdentifierResponse> {
  const request = workStoreIdentifierRequestSchema.parse(input)
  const auth = requireAuthContext()
  const { data } = await api.put<unknown>(
    `/api/works/${encodeURIComponent(request.workId)}/store-identifier`,
    {
      identifier: request.identifier,
      previousIdentifier: request.previousIdentifier
    },
    { headers: getAuthHeaders(auth) }
  )
  assertAuthContext(auth)
  return workStoreIdentifierResponseSchema.parse(data)
}

export async function uploadWorkSubmissionAsset(input: unknown): Promise<WorkSubmissionAsset> {
  const request = workUploadAssetIpcRequestSchema.parse(input)
  const auth = requireAuthContext()
  const sha256 = await getUploadSha256(request)
  assertAuthContext(auth)

  const { requestId, cacheKey } = getUploadRequestId(request, sha256)
  const endpoint = `/api/work-submissions/${encodeURIComponent(request.submissionId)}/assets`
  const requestHeaders = {
    ...getAuthHeaders(auth),
    'X-Request-ID': requestId
  }

  const lookupResponse = await api.post<unknown>(
    `${endpoint}/lookup`,
    {
      role: request.role,
      fileName: request.fileName,
      size: request.size,
      sha256,
      packageKind: request.packageKind
    },
    { headers: { ...requestHeaders, 'Content-Type': 'application/json' }, timeout: uploadTimeout }
  )
  assertAuthContext(auth)
  const lookup = workSubmissionAssetLookupResponseSchema.parse(lookupResponse.data)
  if (lookup.asset) {
    uploadRequestIds.delete(cacheKey)
    return lookup.asset
  }

  const body = request.bytes
    ? Buffer.from(request.bytes)
    : createReadStream(request.filePath ?? '')
  try {
    const { data } = await api.put<unknown>(endpoint, body, {
      params: { role: request.role, fileName: request.fileName },
      headers: {
        ...requestHeaders,
        'Content-Type': request.contentType,
        'Content-Length': String(request.size),
        'X-Content-SHA256': sha256
      },
      timeout: uploadTimeout,
      maxBodyLength: Infinity,
      maxContentLength: Infinity
    })
    assertAuthContext(auth)
    const asset = workSubmissionAssetSchema.parse(data)
    uploadRequestIds.delete(cacheKey)
    return asset
  } catch (error) {
    if (!Buffer.isBuffer(body)) body.destroy()
    throw error
  }
}

export async function saveWorkSubmissionDraft(
  input: SaveWorkSubmissionRequest
): Promise<WorkSubmission> {
  const request = saveWorkSubmissionRequestSchema.parse(input)
  const auth = requireAuthContext()
  const { data } = await api.put<unknown>(
    `/api/work-submissions/${encodeURIComponent(request.submissionId)}`,
    { editVersion: request.editVersion, snapshot: request.snapshot },
    { headers: getAuthHeaders(auth) }
  )
  assertAuthContext(auth)
  return workSubmissionSchema.parse(data)
}
