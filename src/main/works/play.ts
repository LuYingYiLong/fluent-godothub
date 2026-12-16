import axios from 'axios'
import {
  workPlayOptionsSchema,
  workPlaySessionSchema,
  workPlayHeartbeatResponseSchema,
  workPurchaseOptionsSchema,
  workPurchaseResponseSchema,
  onlinePlayCoinCost
} from '@shared/godothub/play'
import { workDetailsRequestSchema, workDetailsResponseSchema } from '@shared/godothub/work-details'
import { getAccessToken, getAuthStatus } from '../auth/session'
import { getUserAccess } from '../auth/access'
import { getUserWallet } from '../account/wallet'
import type {
  WorkPlayOptions,
  WorkPlayAccess,
  WorkPlaySessionResult,
  WorkPlayFailure,
  WorkPurchaseOptions,
  WorkPurchaseResult,
  WorkPlayHeartbeatResponse
} from '@shared/godothub/play'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

function authHeaders(): Record<string, string> {
  const token = getAccessToken()
  return token ? { Authorization: token } : {}
}

function assertSameAccount(viewerId: string | null): void {
  if ((getAuthStatus().user?.id ?? null) !== viewerId || (viewerId && !getAccessToken())) {
    throw new Error('The authenticated user has changed')
  }
}

function requestFailure(error: unknown): WorkPlayFailure {
  let message = ''
  if (axios.isAxiosError(error)) {
    const body: unknown = error.response?.data
    if (body && typeof body === 'object' && 'message' in body && typeof body.message === 'string') {
      message = body.message.slice(0, 400)
    }
  }
  return { success: false, code: 'request_failed', message }
}

function denied(access: WorkPlayAccess): WorkPlayFailure {
  return {
    success: false,
    code:
      access.status === 'purchase_required'
        ? 'purchase_required'
        : access.reasonCode === 'login_required'
          ? 'login_required'
          : 'permission_denied',
    message: access.message,
    access
  }
}

export async function getWorkPlayAccess(
  canonicalPath: string,
  locale = 'en'
): Promise<WorkPlayAccess> {
  const request = workDetailsRequestSchema.parse({ canonicalPath, locale })
  const viewerId = getAuthStatus().user?.id ?? null
  const { data } = await api.get<unknown>(`/api/store/resolve${request.canonicalPath}/detail`, {
    params: { locale: request.locale === 'en' ? undefined : request.locale },
    headers: authHeaders()
  })
  assertSameAccount(viewerId)
  const work = workDetailsResponseSchema.parse(data)
  const publicAccess = work.public_game_access === true
  const access: WorkPlayAccess = {
    workId: work.id,
    canonicalPath: work.canonicalPath,
    workTitle: work.title,
    category: work.category,
    viewerId,
    publicAccess,
    commercialAccess: work.commercial_access,
    coinCost: publicAccess ? 0 : onlinePlayCoinCost,
    status: 'ready',
    reasonCode: '',
    messageTitle: '',
    message: '',
    actionUrl: ''
  }
  if (
    work.status !== 'approved' ||
    !work.package_manifest.some((entry) =>
      entry.targets.some((target) => target.platform === 'web')
    )
  ) {
    return { ...access, status: 'blocked', reasonCode: 'unsupported' }
  }
  if (!work.commercial_access.available) {
    return {
      ...access,
      status: 'blocked',
      reasonCode: work.commercial_access.reason_code || 'unavailable'
    }
  }
  if (!publicAccess) {
    if (!viewerId || !getAccessToken())
      return { ...access, status: 'blocked', reasonCode: 'login_required' }
    const permissions = await getUserAccess()
    assertSameAccount(viewerId)
    const action =
      permissions.actions[work.category === 'software' ? 'online_use_software' : 'online_play_game']
    if (!action) throw new Error('Online access permission is missing from the response')
    if (!action.allowed) {
      return {
        ...access,
        status: 'blocked',
        reasonCode: action.reason_code || 'account_denied',
        messageTitle: action.title,
        message: action.message,
        actionUrl: action.href
      }
    }
  }
  if (work.commercial_access.purchase_required) {
    return { ...access, status: 'purchase_required', reasonCode: 'purchase_required' }
  }
  if (!work.commercial_access.can_access) {
    return {
      ...access,
      status: 'blocked',
      reasonCode: work.commercial_access.reason_code || 'unavailable'
    }
  }
  return access
}

export async function getPlaySession(
  canonicalPath: string,
  options: WorkPlayOptions = {}
): Promise<WorkPlaySessionResult> {
  const { freeOnly, expectedWorkId, expectedViewerId } = workPlayOptionsSchema.parse(options)
  try {
    // 启动接口可能扣金币，必须在主进程重新检查，不能相信渲染进程的作品分类或权限
    const access = await getWorkPlayAccess(canonicalPath)
    if (expectedWorkId !== undefined && expectedWorkId !== access.workId) {
      return { success: false, code: 'work_changed', message: '', access }
    }
    if (expectedViewerId !== undefined && expectedViewerId !== access.viewerId) {
      return { success: false, code: 'account_changed', message: '', access }
    }
    if (access.status !== 'ready') return denied(access)
    if (!access.publicAccess && (freeOnly || !expectedWorkId || !expectedViewerId)) {
      return { success: false, code: 'confirmation_required', message: '', access }
    }
    assertSameAccount(access.viewerId)
    const { data } = await api.get<unknown>(`/api/store/resolve${access.canonicalPath}/play`, {
      params: { ...(access.publicAccess ? { free_only: 1 } : {}), client_type: 'web' },
      headers: authHeaders()
    })
    assertSameAccount(access.viewerId)
    return { success: true, session: workPlaySessionSchema.parse(data) }
  } catch (error) {
    return requestFailure(error)
  }
}

export async function purchaseWork(
  canonicalPath: string,
  options: WorkPurchaseOptions,
  locale = 'en'
): Promise<WorkPurchaseResult> {
  const input = workPurchaseOptionsSchema.parse(options)
  try {
    const access = await getWorkPlayAccess(canonicalPath, locale)
    if (input.workId !== access.workId)
      return { success: false, code: 'work_changed', message: '', access }
    if (input.expectedViewerId !== access.viewerId)
      return { success: false, code: 'account_changed', message: '', access }
    if (access.status === 'blocked') return denied(access)
    // 重试前先查询服务端归属，已购买时不再请求扣点券
    if (access.status === 'ready') return { success: true, access }
    if (!access.viewerId || !getAccessToken())
      return { success: false, code: 'login_required', message: '', access }
    if (access.commercialAccess.price_credit !== input.expectedPriceCredit) {
      return { success: false, code: 'price_changed', message: '', access }
    }
    const wallet = await getUserWallet()
    assertSameAccount(access.viewerId)
    if (wallet.balances.credit < input.expectedPriceCredit) {
      return { success: false, code: 'insufficient_credit', message: '', access }
    }
    const { data } = await api.post<unknown>(
      `/api/works/${encodeURIComponent(access.workId)}/purchase`,
      { expected_price_credit: input.expectedPriceCredit },
      { headers: { ...authHeaders(), 'Idempotency-Key': input.idempotencyKey } }
    )
    assertSameAccount(access.viewerId)
    const response = workPurchaseResponseSchema.parse(data)
    if (response.access.work_id !== access.workId)
      throw new Error('Purchase response work ID mismatch')
    const fresh = await getWorkPlayAccess(canonicalPath, locale)
    assertSameAccount(access.viewerId)
    return { success: true, access: fresh }
  } catch (error) {
    return requestFailure(error)
  }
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
