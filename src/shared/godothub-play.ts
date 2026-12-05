import { z } from 'zod'

export const workPlayOptionsSchema = z.object({
  freeOnly: z.boolean().default(true)
})

export type WorkPlayOptions = z.input<typeof workPlayOptionsSchema>

export const workPlaySessionSchema = z.looseObject({
  check_in: z.unknown().optional(),
  heartbeat_interval_seconds: z.number().positive().optional(),
  lease_seconds: z.number().positive().optional(),
  play_session_id: z.string().min(1).optional(),
  play_url: z.string().url()
})

export const workPlayHeartbeatResponseSchema = z.looseObject({
  check_in: z.unknown(),
  lease_seconds: z.number().positive(),
  month_seconds: z.number().nonnegative(),
  period_timezone: z.string(),
  play_session_id: z.string().min(1),
  source_added_seconds: z.number().nonnegative(),
  total_seconds: z.number().nonnegative(),
  user_added_seconds: z.number().nonnegative(),
  user_total_online_seconds: z.number().nonnegative(),
  week_number: z.number(),
  week_seconds: z.number().nonnegative(),
  week_start_date: z.string(),
  week_year: z.number(),
  year_seconds: z.number().nonnegative()
})

export type WorkPlaySession = z.infer<typeof workPlaySessionSchema>
export type WorkPlayHeartbeatResponse = z.infer<typeof workPlayHeartbeatResponseSchema>
