import { ipcRenderer } from 'electron'
import type { ShippingApi } from '@shared/ipc/shipping'

export const shippingApi: ShippingApi = {
  getAddresses: () => ipcRenderer.invoke('shipping:get-addresses'),
  getRegions: () => ipcRenderer.invoke('shipping:get-regions'),
  createAddress: (address) => ipcRenderer.invoke('shipping:create-address', address),
  updateAddress: (id, address) => ipcRenderer.invoke('shipping:update-address', { id, address }),
  deleteAddress: (id) => ipcRenderer.invoke('shipping:delete-address', id),
  setDefaultAddress: (id) => ipcRenderer.invoke('shipping:set-default-address', id)
}
