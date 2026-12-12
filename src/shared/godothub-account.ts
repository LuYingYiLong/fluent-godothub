import { z } from 'zod'

export const accountStoreIdentifierResponseSchema = z.looseObject({
  identifier: z.string(),
  nextChangeAt: z.union([z.string(), z.number()]).nullable().optional()
})

export type AccountStoreIdentifierResponse = z.infer<typeof accountStoreIdentifierResponseSchema>
