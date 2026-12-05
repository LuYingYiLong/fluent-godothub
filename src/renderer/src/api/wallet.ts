import type { UserWalletResponse } from '../../../shared/godothub-wallet'

export async function getUserWallet(): Promise<UserWalletResponse> {
  return window.api.wallet.getInfo()
}
