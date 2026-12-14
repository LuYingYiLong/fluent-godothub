import type {
  ApiKeysResponse,
  CreateApiKeyRequest,
  CreateApiKeyResponse,
  RevokeApiKeyResponse
} from '@shared/godothub/api-keys'

export function listApiKeys(): Promise<ApiKeysResponse> {
  return window.api.apiKeys.list()
}

export function createApiKey(request: CreateApiKeyRequest): Promise<CreateApiKeyResponse> {
  return window.api.apiKeys.create(request)
}

export function revokeApiKey(id: string): Promise<RevokeApiKeyResponse> {
  return window.api.apiKeys.revoke(id)
}
