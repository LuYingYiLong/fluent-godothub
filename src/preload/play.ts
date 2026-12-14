import { ipcRenderer } from 'electron'
import type { RendererApi } from '@shared/ipc/api'

export const playApi: RendererApi['play'] = {
  getAccess: (canonicalPath, locale = 'en') =>
    ipcRenderer.invoke('play:get-access', { canonicalPath, locale }),
  purchase: (canonicalPath, options, locale = 'en') =>
    ipcRenderer.invoke('play:purchase', { canonicalPath, locale, options }),
  getSession: (canonicalPath, options = {}) =>
    ipcRenderer.invoke('play:get-session', { canonicalPath, options }),
  sendWorkHeartbeat: (workId, sessionId) =>
    ipcRenderer.invoke('play:work-heartbeat', { workId, sessionId })
}
