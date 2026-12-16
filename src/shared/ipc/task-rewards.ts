import type { ClaimTaskRewardResponse, TaskRewardsResponse } from '../godothub/task-rewards'

export interface TaskRewardsApi {
  getTaskRewards(): Promise<TaskRewardsResponse>
  claimTaskReward(taskId: string): Promise<ClaimTaskRewardResponse>
}
