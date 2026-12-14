import type {
  ApiKeysResponse,
  CreateApiKeyRequest,
  CreateApiKeyResponse,
  RevokeApiKeyResponse
} from '../godothub/api-keys'

export interface ApiKeysApi {
  list(): Promise<ApiKeysResponse>
  create(request: CreateApiKeyRequest): Promise<CreateApiKeyResponse>
  revoke(id: string): Promise<RevokeApiKeyResponse>
}
