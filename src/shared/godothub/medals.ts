import { z } from 'zod'

export const medalOwnerIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/)

export const medalDisplaySchema = z.object({
  id: z.string().min(1),
  collectionId: z.string().min(1),
  collectionName: z.literal('medals'),
  icon: z.string(),
  name: z.string(),
  description: z.string(),
  acquisition_method: z.string().optional()
})

export const medalSchema = medalDisplaySchema.extend({ acquisition_method: z.string() })

export const publicMedalBadgeSchema = medalDisplaySchema.extend({
  created: z.string(),
  updated: z.string(),
  deadline: z.string()
})

export const userMedalRecordSchema = z.object({
  medal: z.string().min(1),
  created: z.string()
})

const skipTotalPageShape = {
  page: z.number().int().positive(),
  perPage: z.number().int().positive(),
  // skipTotal=1 时，服务端用 -1 表示未计算总数
  totalItems: z.number().int().min(-1),
  totalPages: z.number().int().min(-1)
}

export const medalsResponseSchema = z.object({
  ...skipTotalPageShape,
  items: z.array(medalSchema)
})

export const userMedalsResponseSchema = z.object({
  ...skipTotalPageShape,
  items: z.array(userMedalRecordSchema)
})

export const medalPageOptionsSchema = z.object({
  page: z.number().int().positive().default(1),
  perPage: z.number().int().min(1).max(1000).default(1000)
})

export type Medal = z.infer<typeof medalSchema>
export type MedalDisplay = z.infer<typeof medalDisplaySchema>
export type PublicMedalBadge = z.infer<typeof publicMedalBadgeSchema>
export type UserMedalRecord = z.infer<typeof userMedalRecordSchema>
export type MedalsResponse = z.infer<typeof medalsResponseSchema>
export type UserMedalsResponse = z.infer<typeof userMedalsResponseSchema>
export type MedalPageOptions = z.input<typeof medalPageOptionsSchema>

export interface ProfileMedal {
  medal: MedalDisplay
  acquiredAt?: string
}

export interface MyMedalsResponse {
  ownerId: string
  items: ProfileMedal[]
}

export async function collectMedalPages<T>(
  fetchPage: (page: number) => Promise<{ items: T[]; perPage: number }>
): Promise<T[]> {
  const items: T[] = []
  for (let page = 1; ; page += 1) {
    const response = await fetchPage(page)
    items.push(...response.items)
    if (response.items.length < response.perPage) return items
  }
}

export function joinProfileMedals(catalog: Medal[], records: UserMedalRecord[]): ProfileMedal[] {
  const medalsById = new Map(catalog.map((medal) => [medal.id, medal]))
  const earned = new Map<string, ProfileMedal>()
  for (const record of records) {
    const medal = medalsById.get(record.medal)
    if (medal) earned.set(medal.id, { medal, acquiredAt: record.created })
  }
  return [...earned.values()]
}
