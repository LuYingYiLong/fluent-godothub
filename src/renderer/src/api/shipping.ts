import type {
  SaveShippingAddressRequest,
  ShippingAddressMutationResponse,
  ShippingAddressesResponse,
  ShippingRegionsResponse
} from '../../../shared/godothub-shipping'

export async function getUserShippingAddresses(): Promise<ShippingAddressesResponse> {
  return window.api.shipping.getAddresses()
}

export async function getShippingRegions(): Promise<ShippingRegionsResponse> {
  return window.api.shipping.getRegions()
}

export async function createShippingAddress(
  address: SaveShippingAddressRequest
): Promise<ShippingAddressMutationResponse> {
  return window.api.shipping.createAddress(address)
}

export async function updateShippingAddress(
  id: string,
  address: SaveShippingAddressRequest
): Promise<ShippingAddressMutationResponse> {
  return window.api.shipping.updateAddress(id, address)
}

export async function deleteShippingAddress(id: string): Promise<ShippingAddressesResponse> {
  return window.api.shipping.deleteAddress(id)
}

export async function setDefaultShippingAddress(id: string): Promise<ShippingAddressesResponse> {
  return window.api.shipping.setDefaultAddress(id)
}
