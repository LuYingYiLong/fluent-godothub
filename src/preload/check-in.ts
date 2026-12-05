import { ipcRenderer } from 'electron'
import type { CheckInApi } from '../shared/check-in'

export const checkInApi: CheckInApi = {
  getStatus: () => ipcRenderer.invoke('check-in:get-status')
}
