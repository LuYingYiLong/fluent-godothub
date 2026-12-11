import { z } from 'zod'

export const workCardDataSchema = z.object({
  id: z.string(),
  title: z.string(),
  canonicalPath: z.string(),
  short_description: z.string(),
  cover_image: z.string(),
  cover_url: z.string().optional(),
  author_name: z.string(),
  status: z.string().optional(),
  submission_state: z.string().optional(),
  version: z.string().optional()
})

// 用户作品列表含审核与投稿状态
export const userWorkRecordSchema = z.looseObject({
  ...workCardDataSchema.shape,
  author_id: z.string(),
  author_avatar: z.string(),
  author_number_id: z.number().int(),
  category: z.string(),
  status: z.string(),
  submission_id: z.string(),
  submission_state: z.string(),
  is_update: z.boolean(),
  created: z.string(),
  updated: z.string(),
  // 草稿作品尚未发布，API 会省略 published_at
  published_at: z.string().nullable().optional(),
  published_submission_id: z.string().optional(),
  submission_edit_version: z.number().int().positive().optional(),
  submission_revision: z.number().int().nonnegative().optional(),
  submit_time: z.string().optional()
})

export const userWorksResponseSchema = z.looseObject({
  items: z.array(userWorkRecordSchema),
  page: z.number().int().positive(),
  perPage: z.number().int().positive(),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative()
})

export const userWorksOptionsSchema = z.object({
  page: z.number().int().positive().default(1),
  perPage: z.number().int().min(1).max(100).default(100),
  sort: z.enum(['id', '-id']).default('-id')
})

export type WorkCardData = z.infer<typeof workCardDataSchema>
export type UserWorkRecord = z.infer<typeof userWorkRecordSchema>
export type UserWorksResponse = z.infer<typeof userWorksResponseSchema>
export type UserWorksOptions = z.input<typeof userWorksOptionsSchema>
