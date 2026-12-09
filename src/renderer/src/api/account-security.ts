import type { AccountSecurityResponse } from '../../../shared/godothub-account-security'

export async function getUserAccountSecurity(): Promise<AccountSecurityResponse> {
  return window.api.accountSecurity.getInfo()
}
