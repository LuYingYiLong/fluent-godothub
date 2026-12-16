import axios from 'axios'
import {
  claimTaskRewardResponseSchema,
  taskRewardsResponseSchema
} from '@shared/godothub/task-rewards'
import type { ClaimTaskRewardResponse, TaskRewardsResponse } from '@shared/godothub/task-rewards'
import { assertAuthRevision, getAccessToken, getAuthRevision, getAuthStatus } from '../auth/session'
import { refreshEngagementSummary } from '../engagement'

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

export async function claimTaskReward(taskId: string): Promise<ClaimTaskRewardResponse> {
  const token = getAccessToken()
  const userId = getAuthStatus().user?.id
  const revision = getAuthRevision()
  if (!token || !userId) throw new Error('No account is currently logged in')

  const { data } = await api.post<unknown>(
    `/api/user/task-rewards/${encodeURIComponent(taskId)}/claim`,
    undefined,
    { headers: { Authorization: token } }
  )
  const response = claimTaskRewardResponseSchema.parse(data)

  assertAuthRevision(revision)
  const currentAuth = getAuthStatus()
  if (!currentAuth.isAuthenticated || currentAuth.user?.id !== userId) {
    throw new Error('The authenticated user has changed')
  }

  try {
    await refreshEngagementSummary()
  } catch (error) {
    console.warn('Could not refresh engagement summary after claiming a task', error)
  }
  assertAuthRevision(revision)
  return response
}
