import { z } from 'zod'

export const apiKeyScopeSchema = z.enum(['community:write', 'resources:write'])

export const apiKeyIdSchema = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/)

export const createApiKeyRequestSchema = z.object({
  name: z.string().trim().min(1).max(80),
  expires_in_days: z.union([z.literal(7), z.literal(30), z.literal(90), z.literal(365), z.null()]),
  scopes: z.array(apiKeyScopeSchema).min(1)
})

export const apiKeyRecordSchema = z.object({
  id: apiKeyIdSchema,
  name: z.string(),
  prefix: z.string(),
  scopes: z.array(z.string()),
  created_at: z.string(),
  expires_at: z.string().nullable(),
  last_used_at: z.string().nullable()
})

export const apiKeysResponseSchema = z.object({
  data: z.object({ keys: z.array(apiKeyRecordSchema) }),
  request_id: z.string()
})

export const createApiKeyResponseSchema = z.object({
  data: z.object({
    key: apiKeyRecordSchema,
    secret: z.string().min(1)
  }),
  request_id: z.string()
})

export const revokeApiKeyResponseSchema = z.object({
  data: z.object({ removed: z.boolean() }),
  request_id: z.string()
})

export type ApiKeyScope = z.infer<typeof apiKeyScopeSchema>
export type ApiKeyRecord = z.infer<typeof apiKeyRecordSchema>
export type CreateApiKeyRequest = z.infer<typeof createApiKeyRequestSchema>
export type ApiKeysResponse = z.infer<typeof apiKeysResponseSchema>
export type CreateApiKeyResponse = z.infer<typeof createApiKeyResponseSchema>
export type RevokeApiKeyResponse = z.infer<typeof revokeApiKeyResponseSchema>
