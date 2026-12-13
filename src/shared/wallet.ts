import type { RechargeProductsResponse, UserWalletResponse } from './godothub-wallet'

export interface WalletApi {
  getInfo(): Promise<UserWalletResponse>
  getRechargeProducts(): Promise<RechargeProductsResponse>
}
