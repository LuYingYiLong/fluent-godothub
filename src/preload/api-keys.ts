import { ipcRenderer } from 'electron'
import type { ApiKeysApi } from '@shared/ipc/api-keys'

export const apiKeysApi: ApiKeysApi = {
  list: () => ipcRenderer.invoke('api-keys:list'),
  create: (request) => ipcRenderer.invoke('api-keys:create', request),
  revoke: (id) => ipcRenderer.invoke('api-keys:revoke', id)
}
