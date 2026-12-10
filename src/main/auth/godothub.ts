import axios from 'axios'
import { z } from 'zod'
import type { AuthUser, PhoneLoginCredentials } from '../../shared/auth'
import { godotHubAuthRefreshResponseSchema } from '../../shared/godothub-auth'
import type { GodotHubUserRecord } from '../../shared/godothub-auth'
import {
  getAccessToken,
  getAuthStatus,
  getAuthRevision,
  assertAuthRevision,
  saveAuthSession
} from './session'

const api = axios.create({
  baseURL: 'https://godothub.com',
  timeout: 20_000,
  headers: { Accept: 'application/json' }
})

const accountRegion = 'china'
// GodotHub 更新条款后需要同步更新
const termsId = 'u2hacghcs5gay1i'

const phoneLoginResponseSchema = z
  .object({
    token: z.string().min(1),
    record: z
      .object({
        id: z.string().min(1),
        number_id: z.coerce.number(),
        name: z.string(),
        avatar: z.string().nullish()
      })
      .passthrough()
  })
  .passthrough()

export interface GodotHubLoginResult {
  token: string
  user: AuthUser
}

function getResponseMessage(value: unknown): string | null {
  if (typeof value !== 'object' || value === null) return null

  const response = value as Record<string, unknown>
  for (const key of ['message', 'error', 'detail']) {
    if (typeof response[key] === 'string' && response[key].trim()) {
      return response[key].trim().slice(0, 400)
    }
  }

  return null
}

function getRequestErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const responseMessage = getResponseMessage(error.response?.data)
    if (responseMessage) return responseMessage
    if (error.code === 'ECONNABORTED') return 'Request timed out, please try again later'
    if (error.response) return `Request failed (HTTP ${error.response.status})`
  }

  return 'Network request failed, please check your network and try again'
}

export async function requestPhoneLoginCode(
  phone: string,
  captchaVerifyParam: string
): Promise<{ success: true } | { success: false; message: string }> {
  try {
    const response = await api.post('/api/send-phone-login-code', {
      phone,
      account_region: accountRegion,
      captchaVerifyParam
    })

    if (
      typeof response.data === 'object' &&
      response.data !== null &&
      (response.data as Record<string, unknown>).success === false
    ) {
      return {
        success: false,
        message: getResponseMessage(response.data) ?? 'Verification code sending failed'
      }
    }

    return { success: true }
  } catch (error) {
    return { success: false, message: getRequestErrorMessage(error) }
  }
}

export async function loginWithPhone(
  credentials: PhoneLoginCredentials
): Promise<{ success: true; session: GodotHubLoginResult } | { success: false; message: string }> {
  try {
    const response = await api.post('/api/phone-login', {
      phone: credentials.phone,
      code: credentials.code,
      termsId,
      account_region: accountRegion
    })
    const parsed = phoneLoginResponseSchema.safeParse(response.data)

    if (!parsed.success) {
      return { success: false, message: 'Login response format does not meet expectations' }
    }

    const record = parsed.data.record
    return {
      success: true,
      session: {
        token: parsed.data.token,
        user: {
          id: record.id,
          numberId: record.number_id,
          name: record.name,
          avatar: record.avatar ?? ''
        }
      }
    }
  } catch (error) {
    return { success: false, message: getRequestErrorMessage(error) }
  }
}

export async function refreshUserRecord(): Promise<GodotHubUserRecord> {
  const currentToken = getAccessToken()
  const revision = getAuthRevision()
  const userId = getAuthStatus().user?.id
  if (!currentToken) {
    throw new Error('No account is currently logged in')
  }

  const { data } = await api.post<unknown>('/api/collections/users/auth-refresh', undefined, {
    headers: { Authorization: currentToken }
  })

  const response = godotHubAuthRefreshResponseSchema.parse(data)
  const { record } = response
  assertAuthRevision(revision)
  if (record.id !== userId) throw new Error('The authenticated account does not match')

  // 保存接口返回的新令牌，同时更新应用保存的用户摘要
  await saveAuthSession(
    response.token,
    {
      id: record.id,
      numberId: record.number_id,
      name: record.name,
      avatar: record.avatar
    },
    revision
  )

  return record
}
