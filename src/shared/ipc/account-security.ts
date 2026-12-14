import type { AccountSecurityResponse } from '../godothub/account-security'

export interface AccountSecurityApi {
  getInfo(): Promise<AccountSecurityResponse>
}
