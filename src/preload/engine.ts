import { ipcRenderer } from 'electron'
import type { EngineApi } from '../shared/engine'

export const engineApi: EngineApi = {
  getCatalog: (force = false) => ipcRenderer.invoke('engine:get-catalog', { force })
}
