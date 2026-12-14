import type { EngagementSnapshot } from '@shared/ipc/engagement'

export function getEngagementSnapshot(): Promise<EngagementSnapshot> {
  return window.api.engagement.getSnapshot()
}

export function refreshEngagementSummary(): Promise<EngagementSnapshot> {
  return window.api.engagement.refreshSummary()
}
