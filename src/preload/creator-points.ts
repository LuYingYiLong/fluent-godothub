import { ipcRenderer } from 'electron'
import type { CreatorPointsApi } from '@shared/ipc/creator-points'

export const creatorPointsApi: CreatorPointsApi = {
  getReceivedTips: (options) => ipcRenderer.invoke('creator-points:get-received-tips', options),
  getCommission: () => ipcRenderer.invoke('creator-points:get-commission'),
  updateCommission: (percent) =>
    ipcRenderer.invoke('creator-points:update-commission', percent),
  getMembershipIncome: (currency) =>
    ipcRenderer.invoke('creator-points:get-membership-income', currency)
}
