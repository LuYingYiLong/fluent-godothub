import { ipcRenderer } from 'electron'
import type { DownloadApi } from '@shared/ipc/downloads'
import type { DownloadSnapshot } from '@shared/app/download-task'

export const downloadApi: DownloadApi = {
  create: (request) => ipcRenderer.invoke('downloads:create', request),
  createEngine: (request) => ipcRenderer.invoke('downloads:create-engine', request),
  createWork: (request) => ipcRenderer.invoke('downloads:create-work', request),
  getSnapshot: () => ipcRenderer.invoke('downloads:get-snapshot'),
  markAllRead: () => ipcRenderer.invoke('downloads:mark-all-read'),
  pause: (id) => ipcRenderer.invoke('downloads:pause', id),
  resume: (id) => ipcRenderer.invoke('downloads:resume', id),
  cancel: (id) => ipcRenderer.invoke('downloads:cancel', id),
  remove: (id) => ipcRenderer.invoke('downloads:remove', id),
  setSpeedLimit: (id, bytesPerSecond) =>
    ipcRenderer.invoke('downloads:set-speed-limit', { id, bytesPerSecond }),
  configure: (options) => ipcRenderer.invoke('downloads:configure', options),
  chooseSavePath: (fileName) => ipcRenderer.invoke('downloads:choose-save-path', fileName),
  showInFolder: (id) => ipcRenderer.invoke('downloads:show-in-folder', id),
  onChanged: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, snapshot: DownloadSnapshot): void =>
      callback(snapshot)
    ipcRenderer.on('downloads:changed', listener)
    return () => {
      ipcRenderer.removeListener('downloads:changed', listener)
    }
  }
}
