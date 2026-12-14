import { ipcRenderer } from 'electron'
import type { CheckInApi } from '@shared/ipc/check-in'

export const checkInApi: CheckInApi = {
  getStatus: () => ipcRenderer.invoke('check-in:get-status'),
  dailyCheckIn: () => ipcRenderer.invoke('check-in:daily-check-in')
}
