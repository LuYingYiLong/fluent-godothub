import { z } from 'zod'

export const monthlyCheckInSchema = z.object({
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  claimed_days: z.number().int().nonnegative(),
  rewards: z.array(z.number().nonnegative())
})

export const checkInStatusResponseSchema = z.object({
  user_id: z.string().min(1),
  checked_in_today: z.boolean(),
  can_check_in: z.boolean(),
  today_reward: z.number().nonnegative(),
  coins_balance: z.number(),
  streak_days: z.number().int().nonnegative(),
  last_check_in: z.string().nullable(),
  total_check_in_days: z.number().int().nonnegative(),
  max_streak_days: z.number().int().nonnegative(),
  total_earned_coins: z.number().nonnegative(),
  max_held_coins: z.number().nonnegative(),
  monthly_check_in: monthlyCheckInSchema
})

export type MonthlyCheckIn = z.infer<typeof monthlyCheckInSchema>
export type CheckInStatusResponse = z.infer<typeof checkInStatusResponseSchema>

export const alreadyCheckedInResponseSchema = z.object({
  code: z.literal(1301),
  message: z.string()
})

// 未抓到签到成功的原始响应，统一返回重新查询的权威状态
export interface DailyCheckInResult {
  alreadyCheckedIn: boolean
  status: CheckInStatusResponse
}
