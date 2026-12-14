import type { TaskRewardsResponse } from '../godothub/task-rewards'

export interface TaskRewardsApi {
  getTaskRewards(): Promise<TaskRewardsResponse>
}
