import { ipcRenderer } from 'electron'
import type { TaskRewardsApi } from '@shared/ipc/task-rewards'

export const taskRewardsApi: TaskRewardsApi = {
  getTaskRewards: () => ipcRenderer.invoke('task-rewards:get-list')
}
