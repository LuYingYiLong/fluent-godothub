import { computed, ref, shallowRef } from 'vue'
import { engagementSnapshotSchema, type EngagementSnapshot } from '../../../shared/engagement'
import { getEngagementSnapshot, refreshEngagementSummary } from '@renderer/api/engagement'

const snapshot = shallowRef<EngagementSnapshot>({
  revision: -1,
  userId: null,
  summary: null,
  loading: false,
  error: null
})
const requestError = ref('')
let initialized = false
let initialization: Promise<void> | null = null
let unsubscribe: (() => void) | null = null
let generation = 0

function applySnapshot(input: EngagementSnapshot): void {
  const next = engagementSnapshotSchema.parse(input)
  if (next.revision <= snapshot.value.revision) return
  snapshot.value = next
  requestError.value = ''
}

export function initializeEngagementSummary(): Promise<void> {
  if (initialized) return Promise.resolve()
  if (initialization) return initialization
  const current = generation
  unsubscribe ??= window.api.engagement.onChanged((next) => {
    if (generation !== current) return
    try {
      applySnapshot(next)
    } catch {
      requestError.value = 'Invalid engagement summary update'
    }
  })
  const pending = (async () => {
    try {
      const next = await getEngagementSnapshot()
      if (generation !== current) return
      applySnapshot(next)
      initialized = true
      requestError.value = ''
    } catch (error) {
      if (generation === current) requestError.value = 'Could not load engagement summary state'
      throw error
    }
  })()
  initialization = pending
  void pending
    .finally(() => {
      if (initialization === pending) initialization = null
    })
    .catch(() => undefined)
  return pending
}

export async function refreshSummary(): Promise<void> {
  await initializeEngagementSummary()
  const current = generation
  const userId = snapshot.value.userId
  try {
    const next = await refreshEngagementSummary()
    if (generation === current) applySnapshot(next)
  } catch (error) {
    if (generation === current && snapshot.value.userId === userId) {
      requestError.value = 'Could not refresh the engagement summary'
    }
    throw error
  }
}

const engagementState = {
  userId: computed(() => snapshot.value.userId),
  summary: computed(() => snapshot.value.summary),
  hasRedDot: computed(() => snapshot.value.summary?.has_red_dot ?? false),
  unreadMessages: computed(() => snapshot.value.summary?.unread_messages ?? 0),
  pendingTasks: computed(() => snapshot.value.summary?.pending_tasks ?? 0),
  loading: computed(() => snapshot.value.loading),
  errorMessage: computed(() => snapshot.value.error || requestError.value),
  initialize: initializeEngagementSummary,
  refresh: refreshSummary
}

export function useEngagementSummary(): typeof engagementState {
  void initializeEngagementSummary().catch(() => undefined)
  return engagementState
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    generation++
    unsubscribe?.()
    unsubscribe = null
    initialization = null
    initialized = false
  })
}
