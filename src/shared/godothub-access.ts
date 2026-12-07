import { z } from 'zod'

export const accountActionAccessSchema = z.object({
  allowed: z.boolean(),
  href: z.string().default(''),
  message: z.string().default(''),
  reason_code: z.string().default(''),
  title: z.string().default('')
})

export const userAccessResponseSchema = z.object({
  actions: z.record(z.string(), accountActionAccessSchema),
  is_admin: z.boolean()
})

export type UserAccessResponse = z.infer<typeof userAccessResponseSchema>
