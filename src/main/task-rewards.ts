import axios from 'axios'
import { taskRewardsResponseSchema } from '../shared/godothub-task-rewards'
import type { TaskRewardsResponse } from '../shared/godothub-task-rewards'
import { assertAuthRevision, getAccessToken, getAuthRevision, getAuthStatus } from './auth/session'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

export async function getTaskRewards(): Promise<TaskRewardsResponse> {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  const revision = getAuthRevision()
  if (!token || !userId) throw new Error('No account is currently logged in')

  const { data } = await api.get<unknown>('/api/user/task-rewards', {
    headers: { Authorization: token }
  })
  const response = taskRewardsResponseSchema.parse(data)

  assertAuthRevision(revision)
  const currentAuth = getAuthStatus()
  if (!currentAuth.isAuthenticated || currentAuth.user?.id !== userId) {
    throw new Error('The authenticated user has changed')
  }

  return response
}
