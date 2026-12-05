import axios from 'axios'
import { getAccessToken, getAuthStatus } from './auth/session'
import { checkInStatusResponseSchema } from '../shared/godothub-check-in'
import type { CheckInStatusResponse } from '../shared/godothub-check-in'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

export async function getCheckInStatus(): Promise<CheckInStatusResponse> {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  if (!token || !userId) throw new Error('No account is currently logged in')

  const { data } = await api.get<unknown>('/api/users/check-in-status', {
    headers: { Authorization: token }
  })
  const response = checkInStatusResponseSchema.parse(data)

  if (getAuthStatus().user?.id !== userId || !getAccessToken()) {
    throw new Error('The authenticated user has changed')
  }
  if (response.user_id !== userId) throw new Error('Check-in status user does not match')

  return response
}
