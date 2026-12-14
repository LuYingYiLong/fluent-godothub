import { z } from 'zod'
import {
  localizationSchema,
  workCategorySchema,
  workDetailsRequestSchema
} from '../godothub/work-details'

export const catalogWorkRequestSchema = z.object({
  canonicalPath: z
    .string()
    .max(500)
    .regex(/^\/asset\/[\p{L}\p{N}_-]+\/[\p{L}\p{N}_-]+$/u),
  locale: workDetailsRequestSchema.shape.locale
})

export const catalogLocalizationSchema = localizationSchema.extend({
  original: z
    .looseObject({
      markdown: z.string(),
      short_description: z.string()
    })
    .optional()
})

export const catalogWorkDetailsResponseSchema = z.looseObject({
  source: z.literal('godot'),
  kind: z.literal('catalog'),
  id: z.string(),
  canonicalPath: catalogWorkRequestSchema.shape.canonicalPath,
  category: workCategorySchema,
  title: z.string(),
  summary: z.string(),
  markdown: z.string(),
  publisherName: z.string(),
  coverUrl: z.string(),
  coverSourceUrl: z.string(),
  fallbackCoverUrl: z.string(),
  media: z.array(z.string()),
  license: z.string(),
  licenseUrl: z.string(),
  publishedAt: z.string(),
  updatedAt: z.string(),
  localization: catalogLocalizationSchema,
  capabilities: z.looseObject({
    download: z.boolean(),
    social: z.boolean(),
    versions: z.boolean()
  }),
  stats: z.looseObject({
    averageRating: z.number().catch(0),
    viewCount: z.number().catch(0),
    downloadCount: z.number().catch(0),
    ratingSum: z.number().catch(0),
    ratingCount: z.number().catch(0),
    heatScore: z.number().catch(0)
  })
})

export const catalogDownloadOptionSchema = z.looseObject({
  id: z.string(),
  label: z.string(),
  fileName: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  available: z.boolean()
})

export const catalogWorkVersionSchema = z.looseObject({
  versionId: z.string(),
  version: z.string(),
  stable: z.boolean(),
  default: z.boolean(),
  publishedAt: z.string(),
  minGodot: z.string(),
  maxGodot: z.string(),
  markdown: z.string(),
  localization: catalogLocalizationSchema,
  downloadOptions: z.array(catalogDownloadOptionSchema)
})

export const catalogWorkVersionsResponseSchema = z.looseObject({
  versions: z.array(catalogWorkVersionSchema),
  coinCost: z.number().nonnegative(),
  loginRequired: z.boolean()
})

export type CatalogWorkDetailsResponse = z.infer<typeof catalogWorkDetailsResponseSchema>
export type CatalogDownloadOption = z.infer<typeof catalogDownloadOptionSchema>
export type CatalogWorkVersion = z.infer<typeof catalogWorkVersionSchema>
export type CatalogWorkVersionsResponse = z.infer<typeof catalogWorkVersionsResponseSchema>
