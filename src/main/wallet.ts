import axios from 'axios'
import { getAccessToken, getAuthStatus } from './auth/session'
import { userWalletResponseSchema } from '../shared/godothub-wallet'
import type { UserWalletResponse } from '../shared/godothub-wallet'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

export async function getUserWallet(): Promise<UserWalletResponse> {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  if (!token || !userId) throw new Error('No account is currently logged in')

  const { data } = await api.get<unknown>('/api/user/wallet', {
    headers: { Authorization: token }
  })
  const response = userWalletResponseSchema.parse(data)
  if (!getAccessToken() || getAuthStatus().user?.id !== userId) {
    throw new Error('The authenticated user has changed')
  }
  return response
}
