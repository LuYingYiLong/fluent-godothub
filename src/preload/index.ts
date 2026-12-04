import { contextBridge, ipcRenderer } from 'electron'
import type { AuthApi, PhoneLoginCredentials, RendererApi } from '../shared/auth'

const authApi: AuthApi = {
  requestSmsCode: (phone, captchaVerifyParam) =>
    ipcRenderer.invoke('auth:request-sms-code', { phone, captchaVerifyParam }),
  login: (credentials: PhoneLoginCredentials) => ipcRenderer.invoke('auth:login', credentials),
  getStatus: () => ipcRenderer.invoke('auth:get-status'),
  refreshUserRecord: () => ipcRenderer.invoke('auth:refresh-user-record'),
  logout: () => ipcRenderer.invoke('auth:logout')
}

const api: RendererApi = {
  auth: authApi,
  play: {
    getSession: (canonicalPath) => ipcRenderer.invoke('play:get-session', canonicalPath),
    sendWorkHeartbeat: (workId, sessionId) =>
      ipcRenderer.invoke('play:work-heartbeat', { workId, sessionId }),
    sendUserHeartbeat: (sessionId) => ipcRenderer.invoke('play:user-heartbeat', sessionId)
  },
  getRuntimeVersions: () => ipcRenderer.invoke('app:get-runtime-versions')
}

contextBridge.exposeInMainWorld('api', api)
