import type {
  AuthLoginResult,
  AuthOperationResult,
  AuthStatus,
  PhoneLoginCredentials
} from '../../../shared/auth'
import type { GodotHubUserRecord } from '../../../shared/godothub-auth'

export async function getAuthStatus(): Promise<AuthStatus> {
  return window.api.auth.getStatus()
}

export async function logout(): Promise<void> {
  return window.api.auth.logout()
}

export async function refreshUserRecord(): Promise<GodotHubUserRecord> {
  return window.api.auth.refreshUserRecord()
}

export async function requestSmsCode(
  phone: string,
  captchaVerifyParam: string
): Promise<AuthOperationResult> {
  return window.api.auth.requestSmsCode(phone, captchaVerifyParam)
}

export async function login(credentials: PhoneLoginCredentials): Promise<AuthLoginResult> {
  return window.api.auth.login(credentials)
}
