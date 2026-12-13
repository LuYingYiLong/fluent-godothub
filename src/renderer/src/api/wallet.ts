import type { RechargeProductsResponse, UserWalletResponse } from '@shared/godothub-wallet'

export async function getUserWallet(): Promise<UserWalletResponse> {
  return window.api.wallet.getInfo()
}

export async function getRechargeProducts(): Promise<RechargeProductsResponse> {
  return window.api.wallet.getRechargeProducts()
}
