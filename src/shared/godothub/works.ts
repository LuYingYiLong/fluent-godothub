import { z } from 'zod'
import { godotHubLocaleSchema } from '../app/locale'
import { workDetailsResponseSchema } from './work-details'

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
  published_at: z.string().nullish(),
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

// 用户收藏的作品列表使用游标分页，响应中的作品数据比目录卡片更完整
export const savedGodotWorkSchema = z.looseObject({
  source: z.literal('godot'),
  id: z.string(),
  canonicalPath: z.string(),
  category: z.string(),
  title: z.string(),
  summary: z.string(),
  coverUrl: z.string(),
  fallbackCoverUrl: z.string(),
  stats: z.looseObject({
    viewCount: z.number().catch(0),
    downloadCount: z.number().catch(0),
    ratingSum: z.number().catch(0),
    ratingCount: z.number().catch(0),
    heatScore: z.number().catch(0)
  })
})

export const savedGodotHubWorkSchema = z.looseObject({
  ...workDetailsResponseSchema.partial().shape,
  ...workCardDataSchema.shape,
  published_at: z.string().nullish()
})

export const savedWorkSchema = z.union([savedGodotWorkSchema, savedGodotHubWorkSchema])

export const savedWorksOptionsSchema = z.object({
  locale: godotHubLocaleSchema.default('en'),
  cursor: z.string().optional()
})

export const savedWorksResponseSchema = z.looseObject({
  data: z.looseObject({
    items: z.array(savedWorkSchema),
    next_cursor: z.string()
  }),
  request_id: z.string()
})

export type WorkCardData = z.infer<typeof workCardDataSchema>
export type UserWorkRecord = z.infer<typeof userWorkRecordSchema>
export type UserWorksResponse = z.infer<typeof userWorksResponseSchema>
export type UserWorksOptions = z.input<typeof userWorksOptionsSchema>
export type SavedWork = z.infer<typeof savedWorkSchema>
export type SavedWorksOptions = z.input<typeof savedWorksOptionsSchema>
export type SavedWorksResponse = z.infer<typeof savedWorksResponseSchema>
