import { ipcRenderer } from 'electron'
import type { HistoryApi } from '@shared/ipc/history'

export const historyApi: HistoryApi = {
  getPlayedWorks: (locale) => ipcRenderer.invoke('history:get-played-works', locale),
  getCommunityHistory: (locale) => ipcRenderer.invoke('history:get-community', locale),
  clearCommunityHistory: () => ipcRenderer.invoke('history:clear-community')
}
