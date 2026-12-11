import { z } from 'zod'

const paginatedCollectionResponseShape = {
  page: z.number().int().positive(),
  perPage: z.number().int().positive(),
  totalItems: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative()
}

export const workUploadTagSchema = z.looseObject({
  id: z.string(),
  name: z.string(),
  active: z.boolean(),
  sort_order: z.number().int(),
  expires_at: z.string().optional(),
  collectionId: z.string().optional(),
  collectionName: z.string().optional(),
  created: z.string().optional(),
  updated: z.string().optional()
})

export const workUploadTagsResponseSchema = z.looseObject({
  items: z.array(workUploadTagSchema),
  ...paginatedCollectionResponseShape
})

export const workResourceClassificationSchema = z.looseObject({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  resource_type: z.enum(['game', 'software', 'plugin', 'template', 'asset', 'other']),
  active: z.boolean(),
  sort_order: z.number().int(),
  collectionId: z.string().optional(),
  collectionName: z.string().optional()
})

export const workResourceClassificationsResponseSchema = z.looseObject({
  items: z.array(workResourceClassificationSchema),
  ...paginatedCollectionResponseShape
})

export const developerTermsSchema = z.looseObject({
  id: z.string(),
  title: z.string(),
  content: z.string(),
  version: z.string(),
  active: z.boolean(),
  effective_date: z.string(),
  collectionId: z.string().optional(),
  collectionName: z.string().optional(),
  created: z.string().optional(),
  updated: z.string().optional()
})

export const developerTermsResponseSchema = z.looseObject({
  items: z.array(developerTermsSchema),
  ...paginatedCollectionResponseShape
})

export type WorkUploadTag = z.infer<typeof workUploadTagSchema>
export type WorkUploadTagsResponse = z.infer<typeof workUploadTagsResponseSchema>
export type WorkResourceClassification = z.infer<typeof workResourceClassificationSchema>
export type WorkResourceType = WorkResourceClassification['resource_type']
export type WorkResourceClassificationsResponse = z.infer<
  typeof workResourceClassificationsResponseSchema
>
export type DeveloperTerms = z.infer<typeof developerTermsSchema>
export type DeveloperTermsResponse = z.infer<typeof developerTermsResponseSchema>
