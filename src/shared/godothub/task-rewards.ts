import { z } from 'zod'

export const taskRewardSchema = z
  .object({
    id: z.string().min(1),
    task_key: z.string().min(1),
    title: z.string(),
    description: z.string().optional(),
    coins: z.number().nonnegative(),
    status: z.string().min(1),
    claimable: z.boolean(),
    created: z.string().optional(),
    resource_type: z.string().optional()
  })
  .passthrough()

export const taskRewardsResponseSchema = z.object({
  items: z.array(taskRewardSchema)
})

export const claimTaskRewardIdSchema = z.string().min(1)

export const claimTaskRewardResponseSchema = z.object({
  task_id: z.string().min(1),
  coins: z.number().nonnegative(),
  coins_balance: z.number().nonnegative(),
  message: z.string()
})

export type TaskReward = z.infer<typeof taskRewardSchema>
export type TaskRewardsResponse = z.infer<typeof taskRewardsResponseSchema>
export type ClaimTaskRewardResponse = z.infer<typeof claimTaskRewardResponseSchema>
