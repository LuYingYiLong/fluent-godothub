import { ipcRenderer } from 'electron'
import type { PaymentsApi } from '@shared/ipc/payments'

export const paymentsApi: PaymentsApi = {
  getRechargeProducts: () => ipcRenderer.invoke('payments:get-recharge-products'),
  createRechargeOrder: (request) => ipcRenderer.invoke('payments:create-recharge-order', request),
  getRechargeOrder: (orderId) => ipcRenderer.invoke('payments:get-recharge-order', { orderId })
}
