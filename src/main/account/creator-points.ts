import axios from 'axios'
import {
  creatorCommissionPercentSchema,
  creatorCommissionResponseSchema,
  creatorTipsReceivedOptionsSchema,
  creatorTipsReceivedResponseSchema,
  membershipIncomeCurrencySchema,
  membershipIncomeResponseSchema,
  updateCreatorCommissionResponseSchema
} from '@shared/godothub/creator-points'
import type {
  CreatorCommissionPercent,
  CreatorCommissionResponse,
  CreatorTipsReceivedOptions,
  CreatorTipsReceivedResponse,
  MembershipIncomeResponse,
  UpdateCreatorCommissionResponse
} from '@shared/godothub/creator-points'
import { assertAuthRevision, getAccessToken, getAuthRevision, getAuthStatus } from '../auth/session'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

interface AuthContext {
  token: string
  userId: string
  revision: number
}

function requireAuthContext(): AuthContext {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  if (!token || !userId) throw new Error('No account is currently logged in')
  return { token, userId, revision: getAuthRevision() }
}

function assertAuthContext(context: AuthContext): void {
  assertAuthRevision(context.revision)
  if (getAuthStatus().user?.id !== context.userId) {
    throw new Error('The authenticated user has changed')
  }
}

function getAuthHeaders(context: AuthContext): Record<string, string> {
  return { Authorization: context.token }
}

export async function getReceivedCreatorTips(
  input: CreatorTipsReceivedOptions = {}
): Promise<CreatorTipsReceivedResponse> {
  const options = creatorTipsReceivedOptionsSchema.parse(input)
  const auth = requireAuthContext()
  const { data } = await api.get<unknown>('/api/user/creator-tips/received', {
    headers: getAuthHeaders(auth),
    params: { page: options.page, per_page: options.perPage }
  })
  assertAuthContext(auth)
  return creatorTipsReceivedResponseSchema.parse(data)
}

export async function getCreatorCommission(): Promise<CreatorCommissionResponse> {
  const auth = requireAuthContext()
  const { data } = await api.get<unknown>('/api/user/creator-commission', {
    headers: getAuthHeaders(auth)
  })
  assertAuthContext(auth)
  return creatorCommissionResponseSchema.parse(data)
}

export async function updateCreatorCommission(
  percent: CreatorCommissionPercent
): Promise<UpdateCreatorCommissionResponse> {
  const validatedPercent = creatorCommissionPercentSchema.parse(percent)
  const auth = requireAuthContext()
  const { data } = await api.put<unknown>(
    '/api/user/creator-commission',
    { percent: validatedPercent },
    { headers: getAuthHeaders(auth) }
  )
  assertAuthContext(auth)
  return updateCreatorCommissionResponseSchema.parse(data)
}

export async function getMembershipIncome(currency = 'credit'): Promise<MembershipIncomeResponse> {
  const validatedCurrency = membershipIncomeCurrencySchema.parse(currency)
  const auth = requireAuthContext()
  const { data } = await api.get<unknown>('/api/community/membership-income', {
    headers: getAuthHeaders(auth),
    params: { currency: validatedCurrency }
  })
  assertAuthContext(auth)
  return membershipIncomeResponseSchema.parse(data)
}
