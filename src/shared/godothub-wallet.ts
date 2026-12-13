import { z } from 'zod'

export const walletBalancesSchema = z.object({
  coin: z.number().nonnegative(),
  diamond: z.number().nonnegative(),
  credit: z.number().nonnegative(),
  creator_point: z.number().nonnegative()
})

export const userWalletResponseSchema = z.object({
  account_region: z.string(),
  balances: walletBalancesSchema,
  recharge_enabled: z.boolean()
})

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

export type WalletBalances = z.infer<typeof walletBalancesSchema>
export type UserWalletResponse = z.infer<typeof userWalletResponseSchema>
export type RechargeProduct = z.infer<typeof rechargeProductSchema>
export type RechargeProductsResponse = z.infer<typeof rechargeProductsResponseSchema>
