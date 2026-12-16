import type { ClaimTaskRewardResponse, TaskRewardsResponse } from '@shared/godothub/task-rewards'

export function getTaskRewards(): Promise<TaskRewardsResponse> {
  return window.api.taskRewards.getTaskRewards()
}

export function claimTaskReward(taskId: string): Promise<ClaimTaskRewardResponse> {
  return window.api.taskRewards.claimTaskReward(taskId)
}
