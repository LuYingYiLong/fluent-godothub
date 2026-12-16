import axios from 'axios'
import {
  apiKeyIdSchema,
  apiKeysResponseSchema,
  createApiKeyRequestSchema,
  createApiKeyResponseSchema,
  revokeApiKeyResponseSchema,
  type ApiKeysResponse,
  type CreateApiKeyRequest,
  type CreateApiKeyResponse,
  type RevokeApiKeyResponse
} from '@shared/godothub/api-keys'
import { assertAuthRevision, getAccessToken, getAuthRevision, getAuthStatus } from '../auth/session'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

function getSession(): { token: string; userId: string; revision: number } {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  if (!token || !userId) throw new Error('No account is currently logged in')
  return { token, userId, revision: getAuthRevision() }
}

function assertSameSession(session: ReturnType<typeof getSession>): void {
  assertAuthRevision(session.revision)
  if (getAuthStatus().user?.id !== session.userId) {
    throw new Error('The authenticated user has changed')
  }
}

export async function listApiKeys(): Promise<ApiKeysResponse> {
  const session = getSession()
  const { data } = await api.get<unknown>('/api/account/api-keys', {
    headers: { Authorization: session.token }
  })
  assertSameSession(session)
  return apiKeysResponseSchema.parse(data)
}

export async function createApiKey(input: CreateApiKeyRequest): Promise<CreateApiKeyResponse> {
  const request = createApiKeyRequestSchema.parse(input)
  const session = getSession()
  const { data } = await api.post<unknown>('/api/account/api-keys', request, {
    headers: { Authorization: session.token }
  })
  assertSameSession(session)
  return createApiKeyResponseSchema.parse(data)
}

export async function revokeApiKey(input: string): Promise<RevokeApiKeyResponse> {
  const id = apiKeyIdSchema.parse(input)
  const session = getSession()
  const { data } = await api.delete<unknown>(`/api/account/api-keys/${encodeURIComponent(id)}`, {
    headers: { Authorization: session.token }
  })
  assertSameSession(session)
  return revokeApiKeyResponseSchema.parse(data)
}
