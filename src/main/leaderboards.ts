import axios from 'axios'
import { leaderboardKindSchema, leaderboardResponseSchema } from '../shared/godothub-leaderboards'
import type { LeaderboardKind, LeaderboardResponse } from '../shared/godothub-leaderboards'
import { getAccessToken, getAuthRevision, getAuthStatus } from './auth/session'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

export async function getLeaderboard(kind: LeaderboardKind): Promise<LeaderboardResponse> {
  const requestedKind = leaderboardKindSchema.parse(kind)
  const token = getAccessToken()
  const authStatus = getAuthStatus()
  const authRevision = getAuthRevision()
  const { data } = await api.get<unknown>(
    `/api/public/users/leaderboard/${requestedKind}`,
    token ? { headers: { Authorization: token } } : undefined
  )
  const response = leaderboardResponseSchema.parse(data)

  if (response.kind !== requestedKind) {
    throw new Error('The leaderboard response does not match the requested kind')
  }
  if (
    authRevision !== getAuthRevision() ||
    authStatus.user?.id !== getAuthStatus().user?.id ||
    authStatus.isAuthenticated !== getAuthStatus().isAuthenticated
  ) {
    throw new Error('The authenticated session has changed')
  }

  return response
}
