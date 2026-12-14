import { ipcRenderer } from 'electron'
import type { AccountSecurityApi } from '@shared/ipc/account-security'

export const accountSecurityApi: AccountSecurityApi = {
  getInfo: () => ipcRenderer.invoke('account-security:get-info')
}
