import { ipcRenderer } from 'electron'
import type { EngineApi } from '@shared/ipc/engine'

export const engineApi: EngineApi = {
  getCatalog: (force = false) => ipcRenderer.invoke('engine:get-catalog', { force }),
  getDownloadUrl: (request) => ipcRenderer.invoke('engine:get-download-url', request)
}
