import type {
  CreateRechargeOrderRequest,
  RechargeOrder,
  RechargeProductsResponse
} from '@shared/godothub-payments'

export async function getRechargeProducts(): Promise<RechargeProductsResponse> {
  return window.api.payments.getRechargeProducts()
}

export async function createRechargeOrder(
  request: CreateRechargeOrderRequest
): Promise<RechargeOrder> {
  return window.api.payments.createRechargeOrder(request)
}

export async function getRechargeOrder(orderId: string): Promise<RechargeOrder> {
  return window.api.payments.getRechargeOrder(orderId)
}
