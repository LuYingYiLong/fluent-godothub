import type { AccountStoreIdentifierResponse } from '@shared/godothub-account'

export function getAccountStoreIdentifier(): Promise<AccountStoreIdentifierResponse> {
  return window.api.account.getStoreIdentifier()
}
