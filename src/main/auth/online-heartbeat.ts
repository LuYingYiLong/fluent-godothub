import axios from 'axios'
import { randomUUID } from 'node:crypto'
import { userOnlineHeartbeatResponseSchema } from '@shared/godothub/online-heartbeat'
import { getAccessToken, getAuthStatus } from './session'
import log from 'electron-log'

const api = axios.create({ baseURL: 'https://godothub.com', timeout: 20_000 })
const heartbeatIntervalMs = 60_000

interface HeartbeatSession {
  id: string
  userId: string
  controller: AbortController | null
}

let activeSession: HeartbeatSession | null = null
let heartbeatTimer: ReturnType<typeof setInterval> | null = null

async function sendHeartbeat(session: HeartbeatSession): Promise<void> {
  if (activeSession !== session || session.controller) return

  const token = getAccessToken()
  if (!token || getAuthStatus().user?.id !== session.userId) {
    stopOnlineHeartbeat()
    return
  }

  const controller = new AbortController()
  session.controller = controller
  try {
    const { data } = await api.post<unknown>(
      '/api/user/online-heartbeat',
      { client_type: 'Web', session_id: session.id },
      { headers: { Authorization: token }, signal: controller.signal }
    )
    if (activeSession !== session) return
    userOnlineHeartbeatResponseSchema.parse(data)
  } catch (error) {
    if (controller.signal.aborted || activeSession !== session) return

    if (axios.isAxiosError(error)) {
      const status = error.response?.status
      // 令牌已被并发刷新时，下一次请求会使用新令牌
      if (status === 401 && getAccessToken() === token) stopOnlineHeartbeat()
      log.warn('User online heartbeat failed', status ? `HTTP ${status}` : 'Network error')
    } else {
      log.warn('User online heartbeat response validation failed')
    }
  } finally {
    session.controller = null
  }
}

export function startOnlineHeartbeat(): void {
  const { isAuthenticated, user } = getAuthStatus()
  if (!isAuthenticated || !user) {
    stopOnlineHeartbeat()
    return
  }
  if (activeSession?.userId === user.id) return

  stopOnlineHeartbeat()
  const session: HeartbeatSession = { id: randomUUID(), userId: user.id, controller: null }
  activeSession = session
  void sendHeartbeat(session)
  heartbeatTimer = setInterval(() => void sendHeartbeat(session), heartbeatIntervalMs)
  heartbeatTimer.unref()
}

export function stopOnlineHeartbeat(): void {
  if (heartbeatTimer !== null) {
    clearInterval(heartbeatTimer)
    heartbeatTimer = null
  }
  const previous = activeSession
  activeSession = null
  previous?.controller?.abort()
}
