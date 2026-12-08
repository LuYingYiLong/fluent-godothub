import axios from 'axios'
import { getAccessToken, getAuthStatus } from './auth/session'
import {
  alreadyCheckedInResponseSchema,
  checkInStatusResponseSchema
} from '../shared/godothub-check-in'
import type { CheckInStatusResponse, DailyCheckInResult } from '../shared/godothub-check-in'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

let pendingCheckIn: { token: string; userId: string; result: Promise<DailyCheckInResult> } | null =
  null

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

async function submitDailyCheckIn(token: string, userId: string): Promise<DailyCheckInResult> {
  let alreadyCheckedIn = false
  try {
    await api.post<unknown>('/api/users/daily-check-in', undefined, {
      headers: { Authorization: token }
    })
  } catch (error) {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 400 &&
      alreadyCheckedInResponseSchema.safeParse(error.response.data).success
    ) {
      alreadyCheckedIn = true
    } else {
      throw error
    }
  }

  if (getAuthStatus().user?.id !== userId || !getAccessToken()) {
    throw new Error('The authenticated user has changed')
  }
  const status = await getCheckInStatus()
  if (status.user_id !== userId) throw new Error('Check-in status user does not match')
  if (!status.checked_in_today) {
    throw new Error('Check-in has not been confirmed, please refresh the status and try again')
  }
  return { alreadyCheckedIn, status }
}

export function dailyCheckIn(): Promise<DailyCheckInResult> {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  if (!token || !userId) return Promise.reject(new Error('No account is currently logged in'))

  // 连续点击共享同一次请求，失败后允许重新签到
  if (pendingCheckIn?.token === token && pendingCheckIn.userId === userId) {
    return pendingCheckIn.result
  }
  const pending = {
    token,
    userId,
    result: submitDailyCheckIn(token, userId).finally(() => {
      if (pendingCheckIn === pending) pendingCheckIn = null
    })
  }
  pendingCheckIn = pending
  return pending.result
}
