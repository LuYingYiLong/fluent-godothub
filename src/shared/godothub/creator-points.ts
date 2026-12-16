import { z } from 'zod'

export const creatorCommissionPercentSchema = z.number().int().min(5).max(30)

export const creatorTipsReceivedOptionsSchema = z.object({
  page: z.number().int().positive().default(1),
  perPage: z.number().int().positive().default(30)
})

export const creatorTipReceivedSenderSchema = z.looseObject({
  id: z.string(),
  number_id: z.number().int(),
  name: z.string(),
  account_status: z.string()
})

export const creatorTipReceivedSourceSchema = z.looseObject({
  type: z.string(),
  id: z.string()
})

export const creatorTipReceivedSchema = z.looseObject({
  id: z.string(),
  credit_amount: z.number().int().nonnegative(),
  creator_point_amount: z.number().nonnegative(),
  sender: creatorTipReceivedSenderSchema,
  source: creatorTipReceivedSourceSchema,
  created_at: z.string()
})

export const creatorTipsReceivedResponseSchema = z.looseObject({
  page: z.number().int().positive(),
  per_page: z.number().int().positive(),
  total_items: z.number().int().nonnegative(),
  total_pages: z.number().int().nonnegative(),
  items: z.array(creatorTipReceivedSchema)
})

export const creatorCommissionResponseSchema = z.looseObject({
  percent: creatorCommissionPercentSchema
})

export const updateCreatorCommissionResponseSchema = z.looseObject({
  percent: creatorCommissionPercentSchema,
  updated_at: z.string()
})

// HAR 中该接口返回的 items 为空，暂时不约束单条收入记录的字段
export const membershipIncomeResponseSchema = z.looseObject({
  data: z.looseObject({
    items: z.array(z.unknown()),
    next_cursor: z.string()
  }),
  request_id: z.string()
})

export const membershipIncomeCurrencySchema = z.string().trim().min(1).default('credit')

export type CreatorCommissionPercent = z.infer<typeof creatorCommissionPercentSchema>
export type CreatorTipsReceivedOptions = z.input<typeof creatorTipsReceivedOptionsSchema>
export type CreatorTipReceived = z.infer<typeof creatorTipReceivedSchema>
export type CreatorTipsReceivedResponse = z.infer<typeof creatorTipsReceivedResponseSchema>
export type CreatorCommissionResponse = z.infer<typeof creatorCommissionResponseSchema>
export type UpdateCreatorCommissionResponse = z.infer<
  typeof updateCreatorCommissionResponseSchema
>
export type MembershipIncomeResponse = z.infer<typeof membershipIncomeResponseSchema>
