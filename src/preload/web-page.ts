import { ipcRenderer } from 'electron'
import type { WebPageApi, WebPageSnapshot, WebPageState } from '@shared/ipc/web-page'

export const webPageApi: WebPageApi = {
  open: (request) => ipcRenderer.invoke('web-page:open', request),
  setBounds: (id, bounds) => ipcRenderer.invoke('web-page:set-bounds', { id, bounds }),
  capture: (id) => ipcRenderer.invoke('web-page:capture', id),
  setVisible: (id, visible) => ipcRenderer.invoke('web-page:set-visible', { id, visible }),
  close: (id) => ipcRenderer.invoke('web-page:close', id),
  goBack: (id) => ipcRenderer.invoke('web-page:go-back', id),
  openLink: (url) => ipcRenderer.invoke('web-page:open-link', url),
  onOpenLink(callback) {
    const listener = (_event: Electron.IpcRendererEvent, url: string): void => callback(url)
    ipcRenderer.on('web-page:open-link', listener)
    return () => ipcRenderer.removeListener('web-page:open-link', listener)
  },
  onStateChanged(callback) {
    const listener = (_event: Electron.IpcRendererEvent, state: WebPageState): void => {
      callback(state)
    }
    ipcRenderer.on('web-page:state-changed', listener)
    return () => ipcRenderer.removeListener('web-page:state-changed', listener)
  },
  onSnapshotChanged(callback) {
    const listener = (_event: Electron.IpcRendererEvent, snapshot: WebPageSnapshot): void => {
      callback(snapshot)
    }
    ipcRenderer.on('web-page:snapshot-changed', listener)
    return () => ipcRenderer.removeListener('web-page:snapshot-changed', listener)
  }
}
