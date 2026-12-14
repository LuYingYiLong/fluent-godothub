import { z } from 'zod'

import { godotHubLocaleSchema } from '../app/locale'

export const workCategorySchema = z
  .enum(['game', 'software', 'plugin', 'template', 'material', 'other', 'asset'])
  .catch('other')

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

export const commercialAccessSchema = z.looseObject({
  work_id: z.string(),
  region: z.string(),
  available: z.boolean(),
  price_credit: z.number(),
  paid: z.boolean(),
  purchased: z.boolean(),
  owner_access: z.boolean(),
  purchase_required: z.boolean(),
  can_access: z.boolean(),
  reason_code: z.string().optional()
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
  size: z.number().nullish(),
  targets: z.array(packageTargetSchema)
})

export const presentationSchema = z.looseObject({
  inputMethods: z.array(z.string()),
  orientation: z.string().optional(),
  requiredInputMethods: z.array(z.string()),
  screenshotOrientation: z.string()
})

export const compatibilityRangeSchema = z.looseObject({
  min: z.string().optional(),
  max: z.string().optional()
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
  comment_count: z.number().catch(0),
  commercial_access: commercialAccessSchema,
  compatibility_range: compatibilityRangeSchema.nullish(),
  cover_image: z.string(),
  created: z.string(),
  description: z.string(),
  download_count: z.number().catch(0),
  heat_score: z.number(),
  icon_image: z.string(),
  id: z.string(),
  international_available: z.boolean(),
  international_price_credit: z.number(),
  localization: localizationSchema,
  package_files: z.array(z.string()),
  package_manifest: z.array(packageManifestEntrySchema),
  package_size: z.string(),
  play_count: z.number().catch(0),
  presentation: presentationSchema,
  price_credit: z.number(),
  public_game_access: z.boolean().optional(),
  published_at: z.string(),
  published_submission_id: z.string(),
  rating_count: z.number(),
  rating_sum: z.number().catch(0),
  resourceIdentifier: z.string(),
  screenshots: z.array(z.string()),
  short_description: z.string(),
  source_language: z.string(),
  status: z.string(),
  tags: z.array(z.string()),
  term_aggreed_version: z.string(),
  title: z.string(),
  total_duration: z.number().catch(0),
  update_note: z.string(),
  updated: z.string(),
  userIdentifier: z.string(),
  version: z.string(),
  version_updated_at: z.string(),
  view_count: z.number().catch(0),
  viewer_region: z.string(),
  web_thread_support: z.boolean()
})

export type WorkCategory = z.infer<typeof workCategorySchema>
export type AuthorPreview = z.infer<typeof authorPreviewSchema>
export type AuthorDetails = z.infer<typeof authorDetailsSchema>
export type CommercialAccess = z.infer<typeof commercialAccessSchema>
export type Localization = z.infer<typeof localizationSchema>
export type PackageTarget = z.infer<typeof packageTargetSchema>
export type PackageManifestEntry = z.infer<typeof packageManifestEntrySchema>
export type WorkPresentation = z.infer<typeof presentationSchema>
export type WorkDetailsResponse = z.infer<typeof workDetailsResponseSchema>

const snapshotArtworkFileSchema = z.looseObject({
  fileName: z.string(),
  objectKey: z.string()
})

export const workReleaseSchema = workDetailsResponseSchema
  .pick({
    id: true,
    authored_languages: true,
    canonicalPath: true,
    category: true,
    classification_ids: true,
    compatibility_range: true,
    description: true,
    localization: true,
    package_files: true,
    package_manifest: true,
    package_size: true,
    presentation: true,
    published_at: true,
    published_submission_id: true,
    resourceIdentifier: true,
    short_description: true,
    source_language: true,
    title: true,
    update_note: true,
    updated: true,
    userIdentifier: true,
    version: true,
    version_updated_at: true,
    web_thread_support: true
  })
  .extend({
    current: z.boolean(),
    status: z.string().optional(),
    snapshot_artwork: z.looseObject({
      cover: snapshotArtworkFileSchema,
      screenshots: z.array(snapshotArtworkFileSchema)
    })
  })

export const workReleasesResponseSchema = z.looseObject({
  versions: z.array(workReleaseSchema)
})

export type CompatibilityRange = z.infer<typeof compatibilityRangeSchema>
export type WorkRelease = z.infer<typeof workReleaseSchema>
export type WorkReleasesResponse = z.infer<typeof workReleasesResponseSchema>

export const workDetailsRequestSchema = z.object({
  canonicalPath: z
    .string()
    .max(500)
    .regex(/^\/[\p{L}\p{N}_-]+\/[\p{L}\p{N}_-]+$/u),
  locale: godotHubLocaleSchema.default('en')
})
