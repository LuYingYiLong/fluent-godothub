import { z } from 'zod'

export const leaderboardKindSchema = z.enum([
  'streak_current',
  'check_in_total',
  'streak_max',
  'coins_current',
  'coins_max_held',
  'coins_total_earned',
  'online_month',
  'online_year',
  'online_all'
])

export const leaderboardEntrySchema = z
  .object({
    rank: z.number().int().positive(),
    user_id: z.string().min(1),
    number_id: z.number().int().positive(),
    name: z.string(),
    avatar: z.string(),
    value: z.number().nonnegative()
  })
  .passthrough()

export const leaderboardResponseSchema = z
  .object({
    kind: leaderboardKindSchema,
    top: z.array(leaderboardEntrySchema),
    current: leaderboardEntrySchema.nullable().optional(),
    logged_in: z.boolean(),
    unranked: z.boolean(),
    rank_limit: z.number().int().nonnegative(),
    generated_at: z.string(),
    period_label: z.string().optional(),
    period_year: z.number().int().optional(),
    period_month: z.number().int().min(1).max(12).optional()
  })
  .passthrough()

export type LeaderboardKind = z.infer<typeof leaderboardKindSchema>
export type LeaderboardEntry = z.infer<typeof leaderboardEntrySchema>
export type LeaderboardResponse = z.infer<typeof leaderboardResponseSchema>
