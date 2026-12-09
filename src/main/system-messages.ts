import axios from 'axios'
import { getAccessToken, getAuthStatus } from './auth/session'
import {
  systemMessagesResponseSchema,
  type SystemMessagesResponse
} from '../shared/godothub-system-messages'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

export async function getSystemMessages(): Promise<SystemMessagesResponse> {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  if (!token || !userId) throw new Error('No account is currently logged in')

  const { data } = await api.get<unknown>('/api/user/system-messages', {
    headers: { Authorization: token }
  })
  const response = systemMessagesResponseSchema.parse(data)

  // 退出或切换账号后，不把上一账号的消息返回给当前页面
  if (!getAccessToken() || getAuthStatus().user?.id !== userId) {
    throw new Error('The authenticated user has changed')
  }
  if (response.items.some((message) => message.user !== userId)) {
    throw new Error('The system messages do not match the authenticated user')
  }
  return response
}
