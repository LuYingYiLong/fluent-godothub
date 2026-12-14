import type {
  CreateRechargeOrderRequest,
  RechargeOrder,
  RechargeProductsResponse
} from '../godothub/payments'

export interface PaymentsApi {
  getRechargeProducts(): Promise<RechargeProductsResponse>
  createRechargeOrder(request: CreateRechargeOrderRequest): Promise<RechargeOrder>
  getRechargeOrder(orderId: string): Promise<RechargeOrder>
}
