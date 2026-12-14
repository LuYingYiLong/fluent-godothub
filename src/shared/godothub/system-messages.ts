import { z } from 'zod'

export const systemMessageMetadataSchema = z
  .looseObject({
    coins: z.number().optional()
  })
  .nullable()

export const systemMessageSchema = z.object({
  body: z.string(),
  collectionId: z.string().min(1),
  collectionName: z.literal('system_messages'),
  created: z.string(),
  id: z.string().min(1),
  metadata: systemMessageMetadataSchema,
  resource_id: z.string(),
  resource_type: z.string(),
  title: z.string(),
  unread: z.boolean(),
  updated: z.string(),
  user: z.string().min(1)
})

export const systemMessagesResponseSchema = z.object({
  items: z.array(systemMessageSchema),
  next_cursor: z.string(),
  read_before: z.string().nullable()
})

export type SystemMessageMetadata = z.infer<typeof systemMessageMetadataSchema>
export type SystemMessage = z.infer<typeof systemMessageSchema>
export type SystemMessagesResponse = z.infer<typeof systemMessagesResponseSchema>
