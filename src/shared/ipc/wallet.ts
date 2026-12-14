import type { UserWalletResponse } from '../godothub/wallet'

export interface WalletApi {
  getInfo(): Promise<UserWalletResponse>
}
