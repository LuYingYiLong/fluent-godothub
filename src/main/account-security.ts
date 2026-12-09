import axios from 'axios'
import { getAccessToken, getAuthStatus } from './auth/session'
import {
  accountSecurityResponseSchema,
  type AccountSecurityResponse
} from '../shared/godothub-account-security'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

export async function getUserAccountSecurity(): Promise<AccountSecurityResponse> {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  if (!token || !userId) throw new Error('No account is currently logged in')

  const { data } = await api.get<unknown>('/api/user/account-security', {
    headers: { Authorization: token }
  })
  const response = accountSecurityResponseSchema.parse(data)

  // 退出或切换账号后，不把上一账号的安全资料返回给当前页面
  if (!getAccessToken() || getAuthStatus().user?.id !== userId) {
    throw new Error('The authenticated user has changed')
  }
  if (response.user_id !== userId) {
    throw new Error('The account security response does not match the authenticated user')
  }
  return response
}
