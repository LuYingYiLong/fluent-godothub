import { z } from 'zod'

export const engagementSummarySchema = z.object({
  has_red_dot: z.boolean(),
  pending_tasks: z.number().int().nonnegative(),
  unread_messages: z.number().int().nonnegative()
})

export type EngagementSummary = z.infer<typeof engagementSummarySchema>
