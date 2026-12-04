import { z } from 'zod'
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
  ...authorPreviewSchema.shape,
  id: z.string(),
  title: z.string(),
  category: workCategorySchema,
  canonicalPath: z.string(),
  short_description: z.string(),
  cover_image: z.string(),
  version: z.string().optional()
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
  public_game_access: z.boolean(),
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

export const workPlaySessionSchema = z.looseObject({
  check_in: z.unknown(),
  heartbeat_interval_seconds: z.number().positive(),
  lease_seconds: z.number().positive(),
  play_session_id: z.string().min(1),
  play_url: z.string().url()
})

export const workPlayHeartbeatResponseSchema = z.looseObject({
  check_in: z.unknown(),
  lease_seconds: z.number().positive(),
  month_seconds: z.number().nonnegative(),
  period_timezone: z.string(),
  play_session_id: z.string().min(1),
  source_added_seconds: z.number().nonnegative(),
  total_seconds: z.number().nonnegative(),
  user_added_seconds: z.number().nonnegative(),
  user_total_online_seconds: z.number().nonnegative(),
  week_number: z.number(),
  week_seconds: z.number().nonnegative(),
  week_start_date: z.string(),
  week_year: z.number(),
  year_seconds: z.number().nonnegative()
})

export const userOnlineHeartbeatResponseSchema = z.looseObject({
  user_id: z.string(),
  client_type: z.string(),
  session_id: z.string().min(1),
  added_seconds: z.number().nonnegative(),
  source_added_seconds: z.number().nonnegative(),
  total_online_seconds: z.number().nonnegative(),
  week_online_seconds: z.number().nonnegative(),
  month_online_seconds: z.number().nonnegative(),
  year_online_seconds: z.number().nonnegative(),
  week_year: z.number(),
  week_number: z.number(),
  week_start_date: z.string(),
  period_timezone: z.string(),
  last_seen_at: z.number(),
  online: z.boolean()
})

export type WorkCategory = z.infer<typeof workCategorySchema>
export type AuthorPreview = z.infer<typeof authorPreviewSchema>
export type AuthorDetails = z.infer<typeof authorDetailsSchema>
export type CatalogFeedResponse = z.infer<typeof catalogFeedResponseSchema>
export type CatalogFeedItem = z.infer<typeof catalogFeedItemSchema>
export type CatalogFeedWork = z.infer<typeof catalogFeedWorkSchema>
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
export type WorkPlaySession = z.infer<typeof workPlaySessionSchema>
export type WorkPlayHeartbeatResponse = z.infer<typeof workPlayHeartbeatResponseSchema>
export type UserOnlineHeartbeatResponse = z.infer<typeof userOnlineHeartbeatResponseSchema>
