import { z } from 'zod'
import { engagementSummarySchema } from '../godothub/engagement'

export const engagementSnapshotSchema = z.object({
  revision: z.number().int().nonnegative().safe(),
  userId: z.string().nullable(),
  summary: engagementSummarySchema.nullable(),
  loading: z.boolean(),
  error: z.string().nullable()
})

export type EngagementSnapshot = z.infer<typeof engagementSnapshotSchema>

export interface EngagementApi {
  getSnapshot(): Promise<EngagementSnapshot>
  refreshSummary(): Promise<EngagementSnapshot>
  onChanged(callback: (snapshot: EngagementSnapshot) => void): () => void
}
