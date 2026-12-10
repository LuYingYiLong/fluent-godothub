import { ipcRenderer } from 'electron'
import type { TaskRewardsApi } from '../shared/task-rewards'

export const taskRewardsApi: TaskRewardsApi = {
  getTaskRewards: () => ipcRenderer.invoke('task-rewards:get-list')
}
