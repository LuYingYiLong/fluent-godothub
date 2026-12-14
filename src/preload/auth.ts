import { ipcRenderer } from 'electron'
import type { AuthApi } from '@shared/ipc/auth'

export const authApi: AuthApi = {
  requestSmsCode: (phone, captchaVerifyParam) =>
    ipcRenderer.invoke('auth:request-sms-code', { phone, captchaVerifyParam }),
  login: (credentials) => ipcRenderer.invoke('auth:login', credentials),
  getStatus: () => ipcRenderer.invoke('auth:get-status'),
  getAccess: () => ipcRenderer.invoke('auth:get-access'),
  refreshUserRecord: () => ipcRenderer.invoke('auth:refresh-user-record'),
  logout: () => ipcRenderer.invoke('auth:logout')
}
