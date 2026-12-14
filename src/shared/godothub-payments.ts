import { z } from 'zod'

export const rechargeProductSchema = z.object({
  id: z.string(),
  amount_fen: z.number().int().nonnegative(),
  credit_amount: z.number().nonnegative()
})

export const rechargeProductsResponseSchema = z.object({
  provider: z.string(),
  enabled: z.boolean(),
  products: z.array(rechargeProductSchema),
  jsapi_enabled: z.boolean(),
  wechat_authorized: z.boolean()
})

export const rechargeOrderSchema = z.object({
  id: z.string(),
  channel: z.string(),
  provider: z.string(),
  product_id: z.string(),
  status: z.string(),
  amount_fen: z.number().int().nonnegative(),
  credit_amount: z.number().nonnegative(),
  code_url: z.string().nullable().optional(),
  expires_at: z.string(),
  created_at: z.string(),
  paid_at: z.string().nullable().optional()
})

export const createRechargeOrderRequestSchema = z.object({
  provider: z.string().min(1),
  productId: z.string().min(1),
  idempotencyKey: z.string().min(1).max(128)
})

export const getRechargeOrderRequestSchema = z.object({
  orderId: z.string().min(1).max(128)
})

export type RechargeProduct = z.infer<typeof rechargeProductSchema>
export type RechargeProductsResponse = z.infer<typeof rechargeProductsResponseSchema>
export type RechargeOrder = z.infer<typeof rechargeOrderSchema>
export type CreateRechargeOrderRequest = z.infer<typeof createRechargeOrderRequestSchema>
