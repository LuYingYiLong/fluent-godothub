import axios from 'axios'
import {
  accountStoreIdentifierResponseSchema,
  type AccountStoreIdentifierResponse
} from '@shared/godothub/account'
import { assertAuthRevision, getAccessToken, getAuthRevision, getAuthStatus } from '../auth/session'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

export async function getAccountStoreIdentifier(): Promise<AccountStoreIdentifierResponse> {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  const authRevision = getAuthRevision()
  if (!token || !userId) throw new Error('No account is currently logged in')

  const { data } = await api.get<unknown>('/api/account/store-identifier', {
    headers: { Authorization: token }
  })
  assertAuthRevision(authRevision)
  if (getAuthStatus().user?.id !== userId) {
    throw new Error('The authenticated user has changed')
  }

  return accountStoreIdentifierResponseSchema.parse(data)
}
