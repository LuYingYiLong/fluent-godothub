import axios from 'axios'
import {
  createRechargeOrderRequestSchema,
  getRechargeOrderRequestSchema,
  rechargeOrderSchema,
  rechargeProductsResponseSchema
} from '@shared/godothub/payments'
import type {
  CreateRechargeOrderRequest,
  RechargeOrder,
  RechargeProductsResponse
} from '@shared/godothub/payments'
import { assertAuthRevision, getAccessToken, getAuthRevision, getAuthStatus } from '../auth/session'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

interface AuthenticatedPaymentRequest {
  token: string
  userId: string
  revision: number
}

function requireAuthenticatedPaymentRequest(): AuthenticatedPaymentRequest {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  if (!token || !userId) throw new Error('No account is currently logged in')

  return { token, userId, revision: getAuthRevision() }
}

function assertPaymentRequestIsCurrent(request: AuthenticatedPaymentRequest): void {
  assertAuthRevision(request.revision)
  if (getAuthStatus().user?.id !== request.userId) {
    throw new Error('The authenticated user has changed')
  }
}

export async function getRechargeProducts(): Promise<RechargeProductsResponse> {
  const auth = requireAuthenticatedPaymentRequest()
  const { data } = await api.get<unknown>('/api/payments/recharge-products', {
    headers: { Authorization: auth.token }
  })
  const response = rechargeProductsResponseSchema.parse(data)
  assertPaymentRequestIsCurrent(auth)
  return response
}

export async function createRechargeOrder(
  input: CreateRechargeOrderRequest
): Promise<RechargeOrder> {
  const requestBody = createRechargeOrderRequestSchema.parse(input)
  const auth = requireAuthenticatedPaymentRequest()
  const { data } = await api.post<unknown>(
    '/api/payments/orders',
    { provider: requestBody.provider, product_id: requestBody.productId },
    {
      headers: {
        Authorization: auth.token,
        'Idempotency-Key': requestBody.idempotencyKey
      }
    }
  )
  const order = rechargeOrderSchema.parse(data)
  assertPaymentRequestIsCurrent(auth)
  return order
}

export async function getRechargeOrder(input: { orderId: string }): Promise<RechargeOrder> {
  const requestBody = getRechargeOrderRequestSchema.parse(input)
  const auth = requireAuthenticatedPaymentRequest()
  const { data } = await api.get<unknown>(
    `/api/payments/orders/${encodeURIComponent(requestBody.orderId)}`,
    { headers: { Authorization: auth.token } }
  )
  const order = rechargeOrderSchema.parse(data)
  assertPaymentRequestIsCurrent(auth)
  return order
}
