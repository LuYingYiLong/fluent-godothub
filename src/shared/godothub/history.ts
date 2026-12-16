import { z } from 'zod'
import { godotHubLocaleSchema } from '../app/locale'
import { workDetailsResponseSchema } from './work-details'
import { workCategorySchema } from './work-details'

export const playedWorkSchema = z.looseObject({
  ...workDetailsResponseSchema.partial().shape,
  id: z.string(),
  title: z.string(),
  category: workCategorySchema,
  canonicalPath: z.string().optional()
})

export const playedWorksResponseSchema = z.looseObject({
  current_month: z.number().int(),
  current_year: z.number().int(),
  generated_at: z.string(),
  period_timezone: z.string().optional(),
  lists: z.looseObject({
    month: z.array(playedWorkSchema),
    year: z.array(playedWorkSchema),
    total: z.array(playedWorkSchema)
  })
})

export const communityHistoryTopicSchema = z.looseObject({
  id: z.string(),
  number_id: z.number().int().optional(),
  kind: z.string(),
  title: z.string(),
  community_slug: z.string().optional(),
  work_title: z.string().optional(),
  can_read: z.boolean().optional(),
  can_reply: z.boolean().optional(),
  can_edit: z.boolean().optional(),
  allowed_reply_media_kinds: z.array(z.string()).nullable().optional(),
  sanitized_html: z.string().optional(),
  author: z
    .looseObject({
      id: z.string().optional(),
      number_id: z.number().int().optional(),
      name: z.string().optional(),
      avatar: z.string().optional(),
      role_title: z.string().optional()
    })
    .optional()
})

export const communityHistoryItemSchema = z.looseObject({
  topic: communityHistoryTopicSchema,
  saved_at: z.number(),
  folder_id: z.string()
})

export const communityHistoryResponseSchema = z.looseObject({
  data: z.looseObject({
    items: z.array(communityHistoryItemSchema),
    next_cursor: z.string()
  }),
  request_id: z.string().optional()
})

export const clearCommunityHistoryResponseSchema = z.looseObject({
  data: z.looseObject({ deleted: z.boolean() }),
  request_id: z.string().optional()
})

export const historyLocaleSchema = godotHubLocaleSchema

export type PlayedWork = z.infer<typeof playedWorkSchema>
export type PlayedWorksResponse = z.infer<typeof playedWorksResponseSchema>
export type CommunityHistoryTopic = z.infer<typeof communityHistoryTopicSchema>
export type CommunityHistoryItem = z.infer<typeof communityHistoryItemSchema>
export type CommunityHistoryResponse = z.infer<typeof communityHistoryResponseSchema>
export type ClearCommunityHistoryResponse = z.infer<typeof clearCommunityHistoryResponseSchema>
