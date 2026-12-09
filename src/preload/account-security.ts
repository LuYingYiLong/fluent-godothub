import { ipcRenderer } from 'electron'
import type { AccountSecurityApi } from '../shared/account-security'

export const accountSecurityApi: AccountSecurityApi = {
  getInfo: () => ipcRenderer.invoke('account-security:get-info')
}
