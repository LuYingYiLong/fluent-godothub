import { ipcRenderer } from 'electron'
import type { LeaderboardsApi } from '@shared/ipc/leaderboards'

export const leaderboardsApi: LeaderboardsApi = {
  getLeaderboard: (kind) => ipcRenderer.invoke('leaderboards:get', kind)
}
