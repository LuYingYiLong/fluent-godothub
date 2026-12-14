import type {
  SaveShippingAddressRequest,
  ShippingAddressMutationResponse,
  ShippingAddressesResponse,
  ShippingRegionsResponse
} from '../godothub/shipping'

export interface ShippingApi {
  getAddresses(): Promise<ShippingAddressesResponse>
  getRegions(): Promise<ShippingRegionsResponse>
  createAddress(address: SaveShippingAddressRequest): Promise<ShippingAddressMutationResponse>
  updateAddress(
    id: string,
    address: SaveShippingAddressRequest
  ): Promise<ShippingAddressMutationResponse>
  deleteAddress(id: string): Promise<ShippingAddressesResponse>
  setDefaultAddress(id: string): Promise<ShippingAddressesResponse>
}
