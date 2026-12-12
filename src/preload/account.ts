import { ipcRenderer } from 'electron'
import type { AccountApi } from '@shared/account'

export const accountApi: AccountApi = {
  getStoreIdentifier: () => ipcRenderer.invoke('account:get-store-identifier')
}
