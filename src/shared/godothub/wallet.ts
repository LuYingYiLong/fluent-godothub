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

export type WalletBalances = z.infer<typeof walletBalancesSchema>
export type UserWalletResponse = z.infer<typeof userWalletResponseSchema>
