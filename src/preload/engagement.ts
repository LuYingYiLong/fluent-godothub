import { ipcRenderer } from 'electron'
import type { EngagementApi, EngagementSnapshot } from '@shared/ipc/engagement'

export const engagementApi: EngagementApi = {
  getSnapshot: () => ipcRenderer.invoke('engagement:get-snapshot'),
  refreshSummary: () => ipcRenderer.invoke('engagement:refresh-summary'),
  onChanged: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, snapshot: EngagementSnapshot): void =>
      callback(snapshot)
    ipcRenderer.on('engagement:changed', listener)
    return () => {
      ipcRenderer.removeListener('engagement:changed', listener)
    }
  }
}
