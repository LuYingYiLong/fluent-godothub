import { ipcRenderer } from 'electron'
import type { CatalogApi } from '@shared/ipc/catalog'

export const catalogApi: CatalogApi = {
  getFeed: (options) => ipcRenderer.invoke('catalog:get-feed', options)
}
