import { z } from 'zod'
import { downloadFileNameSchema } from './download-task'
import { catalogWorkRequestSchema } from './godot-catalog'
import { workDetailsRequestSchema } from './godothub-work-details'

export const workDownloadOptionSchema = z.looseObject({
  id: z.string().min(1),
  label: z.string().optional(),
  fileName: downloadFileNameSchema,
  sizeBytes: z.number().int().nonnegative().safe().nullish(),
  available: z.boolean().default(false),
  sha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/i)
    .optional()
})

export const workDownloadVersionSchema = z.looseObject({
  version: z.string().min(1),
  default: z.boolean().optional(),
  stable: z.boolean().optional(),
  downloadOptions: z.array(workDownloadOptionSchema)
})

export const workDownloadVersionsResponseSchema = z.looseObject({
  versions: z.array(workDownloadVersionSchema),
  loginRequired: z.boolean().optional(),
  coinCost: z.number().nonnegative().optional()
})

export const workDownloadResponseSchema = z.object({
  downloadUrl: z.url({ protocol: /^https$/ }).refine((value) => {
    try {
      const url = new URL(value)
      return !url.username && !url.password
    } catch {
      return false
    }
  }),
  fileName: downloadFileNameSchema,
  sizeBytes: z.number().int().nonnegative().safe().nullish(),
  sha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/i)
    .nullish()
})

export const workDownloadErrorCodeSchema = z.enum([
  'resource_unavailable',
  'version_unavailable',
  'package_unavailable',
  'download_unavailable',
  'download_rate_limited',
  'download_link_unavailable',
  'download_temporarily_unavailable',
  'download_authorization_expired',
  'login_required',
  'account_unavailable',
  'invalid_download_option',
  'download_request_conflict',
  'real_name_required',
  'account_changed',
  'download_task_creation_failed'
])

const sharedDownloadRequestFields = {
  workId: z.string().min(1).max(100),
  locale: workDetailsRequestSchema.shape.locale,
  version: z.string().min(1).max(100),
  downloadOptionId: z.string().min(1).max(200),
  idempotencyKey: z.uuid(),
  expectedSizeBytes: z.number().int().nonnegative().safe().optional(),
  expectedSha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/i)
    .optional(),
  freeOnly: z.literal(true).optional()
}

export const createWorkDownloadRequestSchema = z.discriminatedUnion('source', [
  z.object({
    source: z.literal('godothub'),
    canonicalPath: workDetailsRequestSchema.shape.canonicalPath,
    ...sharedDownloadRequestFields
  }),
  z.object({
    source: z.literal('godot'),
    canonicalPath: catalogWorkRequestSchema.shape.canonicalPath,
    ...sharedDownloadRequestFields
  })
])

export type WorkDownloadOption = z.infer<typeof workDownloadOptionSchema>
export type WorkDownloadVersion = z.infer<typeof workDownloadVersionSchema>
export type WorkDownloadVersionsResponse = z.infer<typeof workDownloadVersionsResponseSchema>
export type WorkDownloadResponse = z.infer<typeof workDownloadResponseSchema>
export type WorkDownloadErrorCode = z.infer<typeof workDownloadErrorCodeSchema>
export type CreateWorkDownloadRequest = z.infer<typeof createWorkDownloadRequestSchema>
