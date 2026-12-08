import z from 'zod'

export const downloadTaskStatusSchema = z.enum([
  'queued',
  'downloading',
  'paused',
  'completed',
  'failed',
  'canceled'
])

export const downloadSourceSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('engine'),
    version: z.string(),
    edition: z.enum(['standard', 'mono']),
    platform: z.string()
  }),
  z.object({
    kind: z.literal('work'),
    workId: z.string(),
    version: z.string()
  })
])

export const downloadTaskSchema = z.object({
  id: z.string(),
  source: downloadSourceSchema,
  url: z.string().url(),
  fileName: z.string(),
  destination: z.string(),
  sizeBytes: z.number().int().nonnegative().nullable(),
  receivedBytes: z.number().int().nonnegative(),
  status: downloadTaskStatusSchema,
  error: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string()
})
