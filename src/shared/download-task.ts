import z from 'zod'
import { engineChannelSchema } from './godot-engine'
import type { CreateWorkDownloadRequest } from './godothub-work-download'

const byteCount = z.number().int().nonnegative().safe()
const httpUrl = z.url({ protocol: /^https?$/ }).refine((value) => {
  try {
    const url = new URL(value)
    return !url.username && !url.password
  } catch {
    return false
  }
}, 'Download URLs must not contain credentials')
export const downloadFileNameSchema = z
  .string()
  .min(1)
  .max(200)
  .refine(
    (name) =>
      !/[\\/:*?"<>|]/u.test(name) &&
      ![...name].some((char) => char.charCodeAt(0) < 32) &&
      !/[. ]$/u.test(name) &&
      !/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/iu.test(name),
    'Invalid download file name'
  )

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
    platform: z.string(),
    arch: z.string().optional(),
    channel: engineChannelSchema.optional()
  }),
  z.object({
    kind: z.literal('work'),
    workId: z.string(),
    version: z.string()
  })
])

export const downloadTaskSchema = z.object({
  id: z.uuid(),
  source: downloadSourceSchema,
  url: httpUrl,
  fileName: downloadFileNameSchema,
  destination: z.string().min(1),
  sizeBytes: byteCount.nullable(),
  receivedBytes: byteCount,
  status: downloadTaskStatusSchema,
  // 旧记录默认已读，避免升级后出现历史消息红点
  read: z.boolean().default(true),
  error: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  expectedSha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/i)
    .nullable()
    .default(null),
  actualSha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/i)
    .nullable()
    .default(null),
  expectedSizeBytes: byteCount.nullable().default(null),
  etag: z.string().nullable().default(null),
  lastModified: z.string().nullable().default(null),
  bytesPerSecond: byteCount.default(0),
  maxBytesPerSecond: byteCount.default(0)
})

export const createDownloadRequestSchema = z.object({
  source: downloadSourceSchema,
  url: httpUrl,
  fileName: downloadFileNameSchema,
  destination: z.string().min(1).optional(),
  expectedSizeBytes: byteCount.nullable().optional(),
  expectedSha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/i)
    .nullable()
    .optional(),
  maxBytesPerSecond: byteCount.optional()
})

export const createEngineDownloadRequestSchema = z.object({
  version: z.string().min(1),
  channel: engineChannelSchema,
  fileName: downloadFileNameSchema,
  destination: z.string().min(1).optional(),
  maxBytesPerSecond: byteCount.optional()
})

export const downloadOptionsSchema = z.object({
  maxConcurrent: z.number().int().min(1).max(8).default(3),
  defaultMaxBytesPerSecond: byteCount.default(0)
})
export const downloadOptionsPatchSchema = z
  .object({
    maxConcurrent: downloadOptionsSchema.shape.maxConcurrent.removeDefault().optional(),
    defaultMaxBytesPerSecond: downloadOptionsSchema.shape.defaultMaxBytesPerSecond
      .removeDefault()
      .optional()
  })
  .strict()
export const downloadTaskIdSchema = z.uuid()
export const downloadSpeedRequestSchema = z.object({
  id: downloadTaskIdSchema,
  bytesPerSecond: byteCount
})
export type DownloadTask = z.infer<typeof downloadTaskSchema>
export type CreateDownloadRequest = z.infer<typeof createDownloadRequestSchema>
export type CreateEngineDownloadRequest = z.infer<typeof createEngineDownloadRequestSchema>
export type DownloadOptions = z.infer<typeof downloadOptionsSchema>
export type DownloadOptionsPatch = z.infer<typeof downloadOptionsPatchSchema>

export const downloadSnapshotSchema = z.object({
  revision: byteCount,
  tasks: z.array(downloadTaskSchema),
  options: downloadOptionsSchema
})
export type DownloadSnapshot = z.infer<typeof downloadSnapshotSchema>

export interface DownloadApi {
  create(request: CreateDownloadRequest): Promise<DownloadTask>
  createEngine(request: CreateEngineDownloadRequest): Promise<DownloadTask>
  createWork(request: CreateWorkDownloadRequest): Promise<DownloadTask>
  getSnapshot(): Promise<DownloadSnapshot>
  markAllRead(): Promise<DownloadSnapshot>
  pause(id: string): Promise<DownloadTask>
  resume(id: string): Promise<DownloadTask>
  cancel(id: string): Promise<DownloadTask>
  remove(id: string): Promise<void>
  setSpeedLimit(id: string, bytesPerSecond: number): Promise<DownloadTask>
  configure(options: DownloadOptionsPatch): Promise<DownloadSnapshot>
  chooseSavePath(fileName: string): Promise<string | null>
  showInFolder(id: string): Promise<void>
  onChanged(callback: (snapshot: DownloadSnapshot) => void): () => void
}
