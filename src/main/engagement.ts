import axios from 'axios'
import { getAccessToken, getAuthStatus } from './auth/session'
import { engagementSummarySchema, type EngagementSummary } from '../shared/godothub-engagement'
import type { EngagementSnapshot } from '../shared/engagement'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

interface SummaryEntry {
  attempted: boolean
  summary: EngagementSummary | null
  loading: boolean
  error: string | null
  pending: Promise<void> | null
  controller: AbortController | null
}

// 仅在本次主进程内保存；每个账号自动查询一次，重新启动程序后重新查询
const entries = new Map<string, SummaryEntry>()
const listeners = new Set<(snapshot: EngagementSnapshot) => void>()
let activeUserId: string | null = null
let generation = 0
let revision = 0

function authenticatedUserId(): string | null {
  return getAccessToken() ? (getAuthStatus().user?.id ?? null) : null
}

function entryFor(userId: string): SummaryEntry {
  let entry = entries.get(userId)
  if (!entry) {
    entry = {
      attempted: false,
      summary: null,
      loading: false,
      error: null,
      pending: null,
      controller: null
    }
    entries.set(userId, entry)
  }
  return entry
}

export function getEngagementSnapshot(): EngagementSnapshot {
  const userId = activeUserId === authenticatedUserId() ? activeUserId : null
  const entry = userId ? entries.get(userId) : undefined
  return structuredClone({
    revision,
    userId,
    summary: entry?.summary ?? null,
    loading: entry?.loading ?? false,
    error: entry?.error ?? null
  })
}

export function onEngagementChanged(listener: (snapshot: EngagementSnapshot) => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function publish(): void {
  revision++
  const snapshot = getEngagementSnapshot()
  for (const listener of listeners) {
    try {
      listener(snapshot)
    } catch {
      console.warn('Could not publish the engagement summary')
    }
  }
}

function activateUser(userId: string | null): void {
  if (activeUserId === userId) return
  generation++
  for (const entry of entries.values()) {
    entry.controller?.abort()
    entry.loading = false
  }
  activeUserId = userId
  publish()
}

function assertSession(userId: string, requestGeneration: number): void {
  if (
    generation !== requestGeneration ||
    activeUserId !== userId ||
    authenticatedUserId() !== userId
  ) {
    throw new Error('The authenticated user has changed')
  }
}

async function fetchSummary(
  entry: SummaryEntry,
  userId: string,
  requestGeneration: number
): Promise<void> {
  assertSession(userId, requestGeneration)
  const token = getAccessToken()
  if (!token) throw new Error('No account is currently logged in')
  const controller = new AbortController()
  entry.attempted = true
  entry.loading = true
  entry.error = null
  entry.controller = controller
  publish()
  try {
    const { data } = await api.get<unknown>('/api/user/engagement/summary', {
      headers: { Authorization: token },
      signal: controller.signal
    })
    const summary = engagementSummarySchema.parse(data)
    assertSession(userId, requestGeneration)
    entry.summary = summary
  } catch (error) {
    if (generation === requestGeneration && authenticatedUserId() === userId) {
      entry.error = 'Could not load the engagement summary'
    }
    throw error
  } finally {
    entry.loading = false
    if (entry.controller === controller) entry.controller = null
    if (generation === requestGeneration && activeUserId === userId) publish()
  }
}

function requestSummary(
  entry: SummaryEntry,
  userId: string,
  requestGeneration: number
): Promise<void> {
  const pending = fetchSummary(entry, userId, requestGeneration).finally(() => {
    if (entry.pending === pending) entry.pending = null
  })
  entry.pending = pending
  return pending
}

export function startEngagementSummary(): void {
  const userId = authenticatedUserId()
  activateUser(userId)
  if (!userId) return
  const entry = entryFor(userId)
  if (entry.attempted) return
  // 自动请求失败也不轮询重试；进入消息页或手动刷新时再重试
  void requestSummary(entry, userId, generation).catch(() => undefined)
}

export async function refreshEngagementSummary(): Promise<EngagementSnapshot> {
  const userId = authenticatedUserId()
  if (!userId) throw new Error('No account is currently logged in')
  activateUser(userId)
  const requestGeneration = generation
  const entry = entryFor(userId)
  // 等启动请求完成后再刷新，确保读取消息后的结果不会被较早的请求覆盖
  while (entry.pending) await entry.pending.catch(() => undefined)
  assertSession(userId, requestGeneration)
  await requestSummary(entry, userId, requestGeneration)
  assertSession(userId, requestGeneration)
  return getEngagementSnapshot()
}

export function clearEngagementSession(): void {
  // 保留本进程已查询过的账号记录，退出时只清空可见状态并作废在途响应
  generation++
  for (const entry of entries.values()) {
    entry.controller?.abort()
    entry.loading = false
  }
  activeUserId = null
  publish()
}
