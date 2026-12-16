import axios from 'axios'
import { historyLocaleSchema } from '@shared/godothub/history'
import type {
  ClearCommunityHistoryResponse,
  CommunityHistoryResponse,
  PlayedWorksResponse
} from '@shared/godothub/history'
import {
  clearCommunityHistoryResponseSchema,
  communityHistoryResponseSchema,
  playedWorksResponseSchema
} from '@shared/godothub/history'
import { assertAuthRevision, getAccessToken, getAuthRevision, getAuthStatus } from '../auth/session'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 30_000,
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

function authHeaders(context: AuthContext): Record<string, string> {
  return { Authorization: context.token }
}

export async function getPlayedWorks(locale: string): Promise<PlayedWorksResponse> {
  const requestedLocale = historyLocaleSchema.parse(locale)
  const auth = requireAuthContext()
  const { data } = await api.get<unknown>('/api/user/played-works', {
    params: { locale: requestedLocale === 'en' ? undefined : requestedLocale },
    headers: authHeaders(auth)
  })
  assertAuthContext(auth)
  return playedWorksResponseSchema.parse(data)
}

export async function getCommunityHistory(locale: string): Promise<CommunityHistoryResponse> {
  const requestedLocale = historyLocaleSchema.parse(locale)
  const auth = requireAuthContext()
  const { data } = await api.get<unknown>('/api/community/me/history', {
    params: { locale: requestedLocale === 'en' ? undefined : requestedLocale },
    headers: authHeaders(auth)
  })
  assertAuthContext(auth)
  return communityHistoryResponseSchema.parse(data)
}

export async function clearCommunityHistory(): Promise<ClearCommunityHistoryResponse> {
  const auth = requireAuthContext()
  const { data } = await api.delete<unknown>('/api/community/me/history', {
    headers: authHeaders(auth)
  })
  assertAuthContext(auth)
  return clearCommunityHistoryResponseSchema.parse(data)
}
