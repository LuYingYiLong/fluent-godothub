import type {
  WorkPlayAccess,
  WorkPlayFailure,
  WorkPlayHeartbeatResponse,
  WorkPlayOptions,
  WorkPlaySession,
  WorkPurchaseOptions,
  WorkPurchaseResult
} from '@shared/godothub-play'
import { useAppSettings } from '@renderer/composables/useAppSettings'

export async function getWorkPlaySession(
  canonicalPath: string,
  options: WorkPlayOptions = {}
): Promise<WorkPlaySession> {
  const path = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`
  const response = await window.api.play.getSession(path, options)
  if (!response.success) throw new WorkPlayError(response)
  return response.session
}

export class WorkPlayError extends Error {
  constructor(readonly response: WorkPlayFailure) {
    super(response.message || response.code)
    this.name = 'WorkPlayError'
  }
}

export function getWorkPlayAccess(
  canonicalPath: string,
  locale: string = useAppSettings().godothubLocale.value
): Promise<WorkPlayAccess> {
  return window.api.play.getAccess(canonicalPath, locale)
}

export function purchaseWork(
  canonicalPath: string,
  options: WorkPurchaseOptions,
  locale: string = useAppSettings().godothubLocale.value
): Promise<WorkPurchaseResult> {
  return window.api.play.purchase(canonicalPath, options, locale)
}

export function sendWorkPlayHeartbeat(
  workId: string,
  playSessionId: string
): Promise<WorkPlayHeartbeatResponse> {
  return window.api.play.sendWorkHeartbeat(workId, playSessionId)
}
