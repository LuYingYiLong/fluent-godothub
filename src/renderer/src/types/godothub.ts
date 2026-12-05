import { z } from 'zod'
export { walletBalancesSchema, userWalletResponseSchema } from '../../../shared/godothub-wallet'
export type { WalletBalances, UserWalletResponse } from '../../../shared/godothub-wallet'
export {
  checkInStatusResponseSchema,
  monthlyCheckInSchema
} from '../../../shared/godothub-check-in'
export type { CheckInStatusResponse, MonthlyCheckIn } from '../../../shared/godothub-check-in'
import { workCardDataSchema } from '../../../shared/godothub-works'
import { publicMedalBadgeSchema } from '../../../shared/godothub-medals'
export { userWorkRecordSchema, userWorksResponseSchema } from '../../../shared/godothub-works'
export type {
  WorkCardData,
  UserWorkRecord,
  UserWorksResponse,
  UserWorksOptions
} from '../../../shared/godothub-works'
export {
  godotHubAuthRefreshResponseSchema,
  godotHubUserRecordSchema
} from '../../../shared/godothub-auth'
export type { GodotHubAuthRefreshResponse, GodotHubUserRecord } from '../../../shared/godothub-auth'

export const workCategorySchema = z.enum([
  'game',
  'software',
  'plugin',
  'template',
  'material',
  'other'
])

export const authorPreviewSchema = z.object({
  author_name: z.string(),
  author_avatar: z.string()
})

export const authorDetailsSchema = authorPreviewSchema.extend({
  author_id: z.string(),
  author_number_id: z.number(),
  author_bio: z.string(),
  author_country: z.string()
})

export const catalogFeedWorkSchema = z.looseObject({
  ...workCardDataSchema.shape,
  ...authorPreviewSchema.shape,
  category: workCategorySchema
})

export const catalogFeedItemSchema = z.looseObject({
  source: z.literal('godothub'),
  work: catalogFeedWorkSchema
})

export const catalogFeedResponseSchema = z.looseObject({
  hasMore: z.boolean(),
  items: z.array(catalogFeedItemSchema),
  nextCursor: z.string().nullable().optional()
})

export const publicProfileIdentitySchema = z.object({
  identifier: z.string(),
  numberId: z.number().int().positive()
})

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

export const authorWorksResponseSchema = z.object({
  items: z.array(catalogFeedWorkSchema),
  nextCursor: z.string().nullable(),
  hasMore: z.boolean()
})

export const commercialAccessSchema = z.looseObject({
  work_id: z.string(),
  region: z.string(),
  available: z.boolean(),
  price_credit: z.number(),
  paid: z.boolean(),
  purchased: z.boolean(),
  owner_access: z.boolean(),
  purchase_required: z.boolean(),
  can_access: z.boolean()
})

export const localizationSchema = z.looseObject({
  source_language: z.string(),
  requested_language: z.string(),
  effective_language: z.string(),
  ready: z.boolean(),
  is_translated: z.boolean(),
  revision_id: z.string()
})

export const packageTargetSchema = z.looseObject({
  architectures: z.array(z.string()),
  platform: z.string()
})

export const packageManifestEntrySchema = z.looseObject({
  fileName: z.string(),
  id: z.string(),
  label: z.string(),
  size: z.number(),
  targets: z.array(packageTargetSchema)
})

export const presentationSchema = z.looseObject({
  inputMethods: z.array(z.string()),
  orientation: z.string(),
  requiredInputMethods: z.array(z.string()),
  screenshotOrientation: z.string()
})

export const workDetailsResponseSchema = z.looseObject({
  ...authorDetailsSchema.shape,
  allow_legacy_versions: z.boolean(),
  audit_opinion: z.string(),
  author: z.string(),
  authored_languages: z.array(z.string()),
  average_rating: z.number(),
  can_revise: z.boolean(),
  can_update: z.boolean(),
  canonicalPath: z.string(),
  category: workCategorySchema,
  china_available: z.boolean(),
  china_price_credit: z.number(),
  classification_ids: z.array(z.string()),
  collectionId: z.string(),
  collectionName: z.string(),
  comment_count: z.number(),
  commercial_access: commercialAccessSchema,
  compatibility_range: z.record(z.string(), z.unknown()),
  cover_image: z.string(),
  created: z.string(),
  description: z.string(),
  download_count: z.number(),
  heat_score: z.number(),
  icon_image: z.string(),
  id: z.string(),
  international_available: z.boolean(),
  international_price_credit: z.number(),
  localization: localizationSchema,
  package_files: z.array(z.string()),
  package_manifest: z.array(packageManifestEntrySchema),
  package_size: z.string(),
  play_count: z.number(),
  presentation: presentationSchema,
  price_credit: z.number(),
  public_game_access: z.boolean().optional(),
  published_at: z.string(),
  published_submission_id: z.string(),
  rating_count: z.number(),
  rating_sum: z.number(),
  resourceIdentifier: z.string(),
  screenshots: z.array(z.string()),
  short_description: z.string(),
  source_language: z.string(),
  status: z.string(),
  tags: z.array(z.string()),
  term_aggreed_version: z.string(),
  title: z.string(),
  total_duration: z.number(),
  update_note: z.string(),
  updated: z.string(),
  userIdentifier: z.string(),
  version: z.string(),
  version_updated_at: z.string(),
  view_count: z.number(),
  viewer_region: z.string(),
  web_thread_support: z.boolean()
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

export type WorkCategory = z.infer<typeof workCategorySchema>
export type AuthorPreview = z.infer<typeof authorPreviewSchema>
export type AuthorDetails = z.infer<typeof authorDetailsSchema>
export type CatalogFeedResponse = z.infer<typeof catalogFeedResponseSchema>
export type CatalogFeedItem = z.infer<typeof catalogFeedItemSchema>
export type CatalogFeedWork = z.infer<typeof catalogFeedWorkSchema>
export type PublicUserResponse = z.infer<typeof publicUserResponseSchema>
export type AuthorWorksResponse = z.infer<typeof authorWorksResponseSchema>
export type CommercialAccess = z.infer<typeof commercialAccessSchema>
export type Localization = z.infer<typeof localizationSchema>
export type PackageTarget = z.infer<typeof packageTargetSchema>
export type PackageManifestEntry = z.infer<typeof packageManifestEntrySchema>
export type WorkPresentation = z.infer<typeof presentationSchema>
export type WorkDetailsResponse = z.infer<typeof workDetailsResponseSchema>
export type RatingAuthor = z.infer<typeof ratingAuthorSchema>
export type WorkRating = z.infer<typeof workRatingSchema>
export type WorkRatingSummary = z.infer<typeof workRatingSummarySchema>
export type WorkRatingsResponse = z.infer<typeof workRatingsResponseSchema>
export {
  workPlaySessionSchema,
  workPlayHeartbeatResponseSchema
} from '../../../shared/godothub-play'
export type {
  WorkPlayOptions,
  WorkPlaySession,
  WorkPlayHeartbeatResponse
} from '../../../shared/godothub-play'
export { userOnlineHeartbeatResponseSchema } from '../../../shared/online-heartbeat'
export type { UserOnlineHeartbeatResponse } from '../../../shared/online-heartbeat'
