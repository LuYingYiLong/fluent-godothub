import { z } from 'zod'
import { commercialAccessSchema, workCategorySchema } from './godothub-work-details'

// HAR 中官网启动确认显示的金币数，与购买作品的点券价格无关
export const onlinePlayCoinCost = 10

export const workPlayAccessSchema = z.object({
  workId: z.string(),
  canonicalPath: z.string(),
  workTitle: z.string(),
  category: workCategorySchema,
  viewerId: z.string().nullable(),
  publicAccess: z.boolean(),
  commercialAccess: commercialAccessSchema,
  coinCost: z.number().nonnegative(),
  status: z.enum(['ready', 'blocked', 'purchase_required']),
  reasonCode: z.string(),
  messageTitle: z.string(),
  message: z.string(),
  actionUrl: z.string()
})

export const workPlayErrorCodeSchema = z.enum([
  'request_failed',
  'permission_denied',
  'purchase_required',
  'confirmation_required',
  'price_changed',
  'insufficient_credit',
  'account_changed',
  'work_changed',
  'unavailable',
  'login_required'
])

const workPlayFailureSchema = z.object({
  success: z.literal(false),
  code: workPlayErrorCodeSchema,
  message: z.string(),
  access: workPlayAccessSchema.optional()
})

export const workPurchaseOptionsSchema = z.object({
  workId: z.string().min(1),
  expectedViewerId: z.string().min(1),
  expectedPriceCredit: z.number().int().positive(),
  idempotencyKey: z
    .string()
    .regex(/^work-purchase:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)
})

export const workPurchaseResponseSchema = z.looseObject({
  access: commercialAccessSchema
})

export const workPurchaseResultSchema = z.discriminatedUnion('success', [
  z.object({ success: z.literal(true), access: workPlayAccessSchema }),
  workPlayFailureSchema
])

export const workPlayOptionsSchema = z.object({
  freeOnly: z.boolean().default(true),
  expectedWorkId: z.string().min(1).optional(),
  expectedViewerId: z.string().nullable().optional()
})

export type WorkPlayOptions = z.input<typeof workPlayOptionsSchema>

export const workPlaySessionSchema = z.looseObject({
  check_in: z.unknown().optional(),
  heartbeat_interval_seconds: z.number().positive().optional(),
  lease_seconds: z.number().positive().optional(),
  play_session_id: z.string().min(1).optional(),
  play_url: z.string().url()
})

export const workPlaySessionResultSchema = z.discriminatedUnion('success', [
  z.object({ success: z.literal(true), session: workPlaySessionSchema }),
  workPlayFailureSchema
])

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
export type WorkPlayAccess = z.infer<typeof workPlayAccessSchema>
export type WorkPlayFailure = z.infer<typeof workPlayFailureSchema>
export type WorkPlaySessionResult = z.infer<typeof workPlaySessionResultSchema>
export type WorkPurchaseOptions = z.infer<typeof workPurchaseOptionsSchema>
export type WorkPurchaseResult = z.infer<typeof workPurchaseResultSchema>
export type WorkPlayHeartbeatResponse = z.infer<typeof workPlayHeartbeatResponseSchema>
