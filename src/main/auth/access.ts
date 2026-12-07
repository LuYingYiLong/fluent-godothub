import axios from 'axios'
import { getAccessToken, getAuthStatus } from './session'
import { userAccessResponseSchema, type UserAccessResponse } from '../../shared/godothub-access'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

export async function getUserAccess(): Promise<UserAccessResponse> {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  if (!token || !userId) throw new Error('No account is currently logged in')

  const { data } = await api.get<unknown>('/api/user/access', {
    headers: { Authorization: token }
  })
  if (!getAccessToken() || getAuthStatus().user?.id !== userId) {
    throw new Error('The authenticated user has changed')
  }
  return userAccessResponseSchema.parse(data)
}
