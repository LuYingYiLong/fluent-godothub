import { ipcRenderer } from 'electron'
import type { RendererApi } from '../shared/api'

export const playApi: RendererApi['play'] = {
  getSession: (canonicalPath) => ipcRenderer.invoke('play:get-session', canonicalPath),
  sendWorkHeartbeat: (workId, sessionId) =>
    ipcRenderer.invoke('play:work-heartbeat', { workId, sessionId }),
  sendUserHeartbeat: (sessionId) => ipcRenderer.invoke('play:user-heartbeat', sessionId)
}
