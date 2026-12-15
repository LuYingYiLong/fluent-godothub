import { z } from 'zod'

export const communityMediaKindSchema = z.enum(['image', 'video', 'audio'])

export const communityMediaVariantSchema = z.looseObject({
  variant: z.string(),
  mime: z.string(),
  size: z.number().int().nonnegative(),
  width: z.number().int().nonnegative(),
  height: z.number().int().nonnegative(),
  bitrate: z.number().nonnegative().optional()
})

export const communityMediaSchema = z.looseObject({
  id: z.string(),
  owner_id: z.string(),
  kind: communityMediaKindSchema,
  mime: z.string(),
  size: z.number().int().nonnegative(),
  width: z.number().int().nonnegative(),
  height: z.number().int().nonnegative(),
  duration_ms: z.number().nonnegative(),
  status: z.string(),
  scan_status: z.string(),
  moderation_status: z.string(),
  error_code: z.string(),
  created_at: z.number(),
  updated_at: z.number(),
  variants: z.array(communityMediaVariantSchema)
})

export const communityMediaResponseSchema = z.looseObject({
  data: communityMediaSchema,
  request_id: z.string()
})

export const communityMediaUploadRequestSchema = z.object({
  kind: communityMediaKindSchema,
  mime: z.string().trim().min(1).max(255),
  size: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  sha256: z.string().regex(/^[\da-f]{64}$/i),
  md5: z.string().regex(/^[\da-f]{32}$/i)
})

// 上传初始化和变体授权的响应体没有被 HAR 保存，保留服务端字段供调用方读取
export const communityRawResponseSchema = z.record(z.string(), z.unknown())

export const communityMediaIdSchema = z.string().trim().min(1).max(200)
export const workRatingIdSchema = z.string().trim().min(1).max(200)

export const communityMediaVariantNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(50)

export const createWorkRatingRequestSchema = z.object({
  workId: z.string().trim().min(1).max(200),
  title: z.string().max(300),
  markdown: z.string().max(100_000),
  rating: z.number().int().min(1).max(5),
  sourceLanguage: z.string().trim().min(1).max(35),
  mediaAssetIds: z.array(communityMediaIdSchema).max(50).default([])
})

export const createWorkRatingResponseSchema = z.looseObject({
  data: z.looseObject({
    status: z.string(),
    topic_id: z.string(),
    topic_number: z.number().int()
  }),
  request_id: z.string()
})

export const deleteWorkRatingResponseSchema = z.looseObject({
  data: z.looseObject({ success: z.boolean() }),
  request_id: z.string()
})

export type CommunityMediaKind = z.infer<typeof communityMediaKindSchema>
export type CommunityMedia = z.infer<typeof communityMediaSchema>
export type CommunityMediaUploadRequest = z.input<typeof communityMediaUploadRequestSchema>
export type CommunityMediaUploadResponse = z.infer<typeof communityRawResponseSchema>
export type CommunityMediaVariantAccessResponse = z.infer<typeof communityRawResponseSchema>
export type CreateWorkRatingRequest = z.input<typeof createWorkRatingRequestSchema>
export type CreateWorkRatingResponse = z.infer<typeof createWorkRatingResponseSchema>
export type DeleteWorkRatingResponse = z.infer<typeof deleteWorkRatingResponseSchema>
