import { z } from 'zod'
import { godotHubLocaleSchema } from '../app/locale'
import { workCardDataSchema } from './works'
import { publicMedalBadgeSchema } from './medals'
import { communityMediaSchema } from './community'
import { authorPreviewSchema, localizationSchema, workCategorySchema } from './work-details'

export const catalogFeedSortBySchema = z.enum([
  'default',
  'popular',
  'latest_published',
  'recent_updated'
])

export const catalogFeedOptionsSchema = z.object({
  category: workCategorySchema.optional(),
  limit: z.number().int().min(1).max(100),
  sortBy: catalogFeedSortBySchema,
  locale: godotHubLocaleSchema.optional(),
  playable: z.boolean().optional(),
  cursor: z.string().optional(),
  classificationId: z.string().trim().min(1).max(100).optional(),
  keyword: z.string().trim().max(200).optional()
})

export const catalogFeedWorkSchema = z.looseObject({
  ...workCardDataSchema.shape,
  ...authorPreviewSchema.shape,
  category: workCategorySchema
})

export const godothubFeedItemSchema = z.looseObject({
  source: z.literal('godothub'),
  work: catalogFeedWorkSchema
})

export const godotFeedItemSchema = z.looseObject({
  source: z.literal('godot'),
  id: z.string(),
  canonicalPath: z.string().regex(/^\/asset\/[^/?#]+\/[^/?#]+$/),
  category: workCategorySchema,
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

export const catalogFeedItemSchema = z.discriminatedUnion('source', [
  godothubFeedItemSchema,
  godotFeedItemSchema
])

export const catalogFeedResponseSchema = z.looseObject({
  hasMore: z.boolean(),
  items: z.array(catalogFeedItemSchema),
  nextCursor: z.string().nullable().optional()
})

export const publicProfileIdentitySchema = z.object({
  identifier: z.string(),
  numberId: z.number().int().positive()
})

export const publicUserIdentifierSchema = z.union([
  z.string().trim().min(1).max(200),
  z.number().int().positive()
])

export const publicUserResponseSchema = z.object({
  id: z.string().min(1),
  collectionId: z.string(),
  collectionName: z.literal('users'),
  number_id: z.number().int().positive(),
  name: z.string(),
  bio: z.string(),
  avatar: z.string(),
  bilibili_url: z.string(),
  steam_url: z.string(),
  discord_url: z.string(),
  country: z.string().optional(),
  badges: z.array(publicMedalBadgeSchema),
  current_coins: z.number(),
  streak_days: z.number(),
  total_earned_coins: z.number(),
  max_held_coins: z.number(),
  total_check_in_days: z.number(),
  max_streak_days: z.number(),
  total_online_seconds: z.number(),
  online_last_seen: z.string(),
  online_status: z.string(),
  created: z.string(),
  updated: z.string(),
  account_status: z.string()
})

export const authorWorksOptionsSchema = z.object({
  authorNumberId: z.number().int().positive(),
  locale: godotHubLocaleSchema.optional(),
  limit: z.number().int().min(1).max(100).default(100),
  cursor: z.string().optional()
})

export const authorWorksResponseSchema = z.object({
  items: z.array(catalogFeedWorkSchema),
  nextCursor: z.string().nullable(),
  hasMore: z.boolean()
})

export const publicUserRatingsOptionsSchema = z.object({
  userId: z.string().trim().min(1).max(200),
  locale: godotHubLocaleSchema.optional(),
  cursor: z.string().optional()
})

export const workRatingsOptionsSchema = z.object({
  workId: z.string().trim().min(1).max(200),
  locale: godotHubLocaleSchema.optional(),
  cursor: z.string().optional()
})

export const ratingAuthorSchema = z.looseObject({
  id: z.string(),
  number_id: z.number(),
  name: z.string(),
  avatar: z.string()
})

export const workRatingSchema = z.looseObject({
  allowed_reply_media_kinds: z.array(z.string()).nullable(),
  can_read: z.boolean(),
  work_id: z.string(),
  work_title: z.string(),
  work_cover_url: z.string().optional(),
  rating: z.number(),
  can_reply: z.boolean(),
  can_edit: z.boolean(),
  id: z.string(),
  number_id: z.number(),
  community_id: z.string(),
  community_slug: z.string(),
  kind: z.string(),
  title: z.string(),
  icon_asset_id: z.string(),
  cover_asset_id: z.string(),
  sanitized_html: z.string(),
  source_language: z.string(),
  reply_count: z.number(),
  edit_version: z.number(),
  last_activity_at: z.number(),
  created_at: z.number(),
  author: ratingAuthorSchema,
  publication_status: z.string().optional(),
  moderation_status: z.string().optional(),
  media: z.array(communityMediaSchema).optional(),
  localization: localizationSchema.optional()
})

export const workRatingSummarySchema = z.looseObject({
  average: z.number(),
  count: z.number()
})

export const workRatingsResponseSchema = z.looseObject({
  data: z.looseObject({
    items: z.array(workRatingSchema),
    next_cursor: z.string(),
    own_rating: workRatingSchema.nullable().optional(),
    summary: workRatingSummarySchema
  }),
  request_id: z.string()
})

export const publicUserRatingsResponseSchema = z.looseObject({
  data: z.looseObject({
    items: z.array(workRatingSchema),
    next_cursor: z.string()
  }),
  request_id: z.string()
})

export type CatalogFeedOptions = z.infer<typeof catalogFeedOptionsSchema>
export type CatalogFeedSortBy = z.infer<typeof catalogFeedSortBySchema>
export type CatalogFeedResponse = z.infer<typeof catalogFeedResponseSchema>
export type CatalogFeedItem = z.infer<typeof catalogFeedItemSchema>
export type CatalogFeedWork = z.infer<typeof catalogFeedWorkSchema>
export type PublicProfileIdentity = z.infer<typeof publicProfileIdentitySchema>
export type PublicUserIdentifier = z.infer<typeof publicUserIdentifierSchema>
export type PublicUserResponse = z.infer<typeof publicUserResponseSchema>
export type AuthorWorksOptions = z.input<typeof authorWorksOptionsSchema>
export type AuthorWorksResponse = z.infer<typeof authorWorksResponseSchema>
export type PublicUserRatingsOptions = z.input<typeof publicUserRatingsOptionsSchema>
export type PublicUserRatingsResponse = z.infer<typeof publicUserRatingsResponseSchema>
export type WorkRatingsOptions = z.input<typeof workRatingsOptionsSchema>
export type RatingAuthor = z.infer<typeof ratingAuthorSchema>
export type WorkRating = z.infer<typeof workRatingSchema>
export type WorkRatingSummary = z.infer<typeof workRatingSummarySchema>
export type WorkRatingsResponse = z.infer<typeof workRatingsResponseSchema>
