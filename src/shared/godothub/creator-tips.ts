import { z } from 'zod'

export const creatorTipTargetTypeSchema = z.enum(['profile', 'work'])

export const creatorTipRequestSchema = z.object({
  targetType: creatorTipTargetTypeSchema,
  targetId: z.string().min(1).max(128),
  creditAmount: z.number().int().positive(),
  idempotencyKey: z.string().uuid()
})

export const creatorTipRecipientSchema = z.object({
  id: z.string(),
  number_id: z.number().int(),
  name: z.string(),
  account_status: z.string()
})

export const creatorTipResponseSchema = z.object({
  id: z.string(),
  credit_amount: z.number().int().nonnegative(),
  creator_point_amount: z.number().nonnegative(),
  recipient: creatorTipRecipientSchema,
  created_at: z.string()
})

export type CreatorTipTargetType = z.infer<typeof creatorTipTargetTypeSchema>
export type CreatorTipRequest = z.infer<typeof creatorTipRequestSchema>
export type CreatorTipRecipient = z.infer<typeof creatorTipRecipientSchema>
export type CreatorTipResponse = z.infer<typeof creatorTipResponseSchema>
