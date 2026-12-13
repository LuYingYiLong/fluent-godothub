import { ipcRenderer } from 'electron'
import type { WalletApi } from '@shared/wallet'

export const walletApi: WalletApi = {
  getInfo: () => ipcRenderer.invoke('wallet:get-info'),
  getRechargeProducts: () => ipcRenderer.invoke('wallet:get-recharge-products')
}
