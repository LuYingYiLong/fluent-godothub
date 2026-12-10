import type { TaskRewardsResponse } from '../../../shared/godothub-task-rewards'

export function getTaskRewards(): Promise<TaskRewardsResponse> {
  return window.api.taskRewards.getTaskRewards()
}
