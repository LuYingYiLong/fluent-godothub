import { ipcRenderer } from 'electron'
import type { RendererApi } from '../shared/api'

export const playApi: RendererApi['play'] = {
  getSession: (canonicalPath, options = {}) =>
    ipcRenderer.invoke('play:get-session', { canonicalPath, options }),
  sendWorkHeartbeat: (workId, sessionId) =>
    ipcRenderer.invoke('play:work-heartbeat', { workId, sessionId })
}
