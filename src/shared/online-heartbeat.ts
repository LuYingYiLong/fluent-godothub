import { z } from 'zod'

export const userOnlineHeartbeatResponseSchema = z.looseObject({
  user_id: z.string(),
  client_type: z.string(),
  session_id: z.string().min(1),
  added_seconds: z.number().nonnegative(),
  source_added_seconds: z.number().nonnegative(),
  total_online_seconds: z.number().nonnegative(),
  week_online_seconds: z.number().nonnegative(),
  month_online_seconds: z.number().nonnegative(),
  year_online_seconds: z.number().nonnegative(),
  week_year: z.number(),
  week_number: z.number(),
  week_start_date: z.string(),
  period_timezone: z.string(),
  last_seen_at: z.union([z.string().min(1), z.number()]),
  online: z.boolean()
})

export type UserOnlineHeartbeatResponse = z.infer<typeof userOnlineHeartbeatResponseSchema>
