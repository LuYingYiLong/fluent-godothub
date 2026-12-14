import { ipcRenderer } from 'electron'
import type { AccountApi } from '@shared/ipc/account'

export const accountApi: AccountApi = {
  getStoreIdentifier: () => ipcRenderer.invoke('account:get-store-identifier')
}
