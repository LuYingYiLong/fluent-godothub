import axios from 'axios'
import { creatorTipRequestSchema, creatorTipResponseSchema } from '@shared/godothub/creator-tips'
import type { CreatorTipRequest, CreatorTipResponse } from '@shared/godothub/creator-tips'
import { assertAuthRevision, getAccessToken, getAuthRevision, getAuthStatus } from '../auth/session'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

export async function sendCreatorTip(input: CreatorTipRequest): Promise<CreatorTipResponse> {
  const request = creatorTipRequestSchema.parse(input)
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  const authRevision = getAuthRevision()
  if (!token || !userId) throw new Error('No account is currently logged in')

  const { data } = await api.post<unknown>(
    '/api/creator-tips',
    {
      target_type: request.targetType,
      target_id: request.targetId,
      credit_amount: request.creditAmount
    },
    {
      headers: {
        Authorization: token,
        'Idempotency-Key': `creator-tip:${request.idempotencyKey}`
      }
    }
  )
  const response = creatorTipResponseSchema.parse(data)

  assertAuthRevision(authRevision)
  if (getAuthStatus().user?.id !== userId) {
    throw new Error('The authenticated user has changed')
  }

  return response
}
