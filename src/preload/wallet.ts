import { ipcRenderer } from 'electron'
import type { WalletApi } from '@shared/ipc/wallet'

export const walletApi: WalletApi = {
  getInfo: () => ipcRenderer.invoke('wallet:get-info')
}
