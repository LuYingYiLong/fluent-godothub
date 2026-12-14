import type { AccountStoreIdentifierResponse } from '../godothub/account'

export interface AccountApi {
  getStoreIdentifier(): Promise<AccountStoreIdentifierResponse>
}
