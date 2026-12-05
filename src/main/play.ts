import axios from 'axios'
import {
  workPlayOptionsSchema,
  workPlaySessionSchema,
  workPlayHeartbeatResponseSchema
} from '../shared/godothub-play'
import { getAccessToken } from './auth/session'
import type {
  WorkPlayOptions,
  WorkPlaySession,
  WorkPlayHeartbeatResponse
} from '../shared/godothub-play'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

function authHeaders(): Record<string, string> {
  const token = getAccessToken()
  return token ? { Authorization: token } : {}
}

export async function getPlaySession(
  canonicalPath: string,
  options: WorkPlayOptions = {}
): Promise<WorkPlaySession> {
  const { freeOnly } = workPlayOptionsSchema.parse(options)
  const headers = authHeaders()
  if (!freeOnly && !headers.Authorization) throw new Error('No account is currently logged in')

  const { data } = await api.get<unknown>(`/api/store/resolve${canonicalPath}/play`, {
    params: { ...(freeOnly ? { free_only: 1 } : {}), client_type: 'web' },
    headers
  })
  return workPlaySessionSchema.parse(data)
}

export async function sendWorkHeartbeat(
  workId: string,
  sessionId: string
): Promise<WorkPlayHeartbeatResponse> {
  const { data } = await api.post<unknown>(
    `/api/collections/works/heartbeat/records/${encodeURIComponent(workId)}`,
    { play_session_id: sessionId },
    { headers: authHeaders() }
  )
  return workPlayHeartbeatResponseSchema.parse(data)
}
