import { z } from 'zod'

export const communityHeatSchema = z.object({
  code: z.string().min(1),
  heat: z.number().nonnegative(),
  drilldown: z.boolean()
})

export const communityMapResponseSchema = z.object({
  generated_at: z.iso.datetime(),
  next_refresh_at: z.iso.datetime(),
  countries: z.array(communityHeatSchema),
  country: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .optional(),
  subdivisions: z.array(communityHeatSchema).optional(),
  unassigned_heat: z.number().nonnegative()
})

const positionSchema = z.tuple([z.number(), z.number()])
const polygonSchema = z.array(z.array(positionSchema))

export const communityGeometrySchema = z.object({
  type: z.literal('FeatureCollection'),
  features: z.array(
    z.object({
      type: z.literal('Feature'),
      properties: z.object({
        code: z.string(),
        name: z.string(),
        name_zh: z.string().optional(),
        country: z.string().optional()
      }),
      geometry: z.discriminatedUnion('type', [
        z.object({ type: z.literal('Polygon'), coordinates: polygonSchema }),
        z.object({ type: z.literal('MultiPolygon'), coordinates: z.array(polygonSchema) })
      ])
    })
  ),
  lines: z
    .array(
      z.object({ country: z.string(), kind: z.string(), coordinates: z.array(positionSchema) })
    )
    .default([]),
  country_centers: z.record(z.string(), z.object({ lat: z.number(), lng: z.number() })).default({})
})

export const communityMapRequestSchema = z.object({
  country: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .optional(),
  requestId: z.string().min(1).max(100)
})

export type CommunityHeat = z.infer<typeof communityHeatSchema>
export type CommunityMapResponse = z.infer<typeof communityMapResponseSchema>
export type CommunityGeometry = z.infer<typeof communityGeometrySchema>
export type CommunityFeature = CommunityGeometry['features'][number]

export interface CommunityRegion {
  code: string
  name: string
  heat: number | null
  drilldown: boolean
  feature?: CommunityFeature
}
