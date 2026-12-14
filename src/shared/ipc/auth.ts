import type { GodotHubUserRecord } from '../godothub/auth'
import type { UserAccessResponse } from '../godothub/access'

export interface AuthUser {
  id: string
  numberId: number
  name: string
  avatar: string
}

export interface PhoneLoginCredentials {
  phone: string
  code: string
}

export type AuthOperationResult = { success: true } | { success: false; message: string }

export type AuthLoginResult =
  { success: true; user: AuthUser } | { success: false; message: string }

export interface AuthStatus {
  isAuthenticated: boolean
  user: AuthUser | null
}

export interface AuthApi {
  requestSmsCode(phone: string, captchaVerifyParam: string): Promise<AuthOperationResult>
  login(credentials: PhoneLoginCredentials): Promise<AuthLoginResult>
  getStatus(): Promise<AuthStatus>
  getAccess(): Promise<UserAccessResponse>
  refreshUserRecord(): Promise<GodotHubUserRecord>
  logout(): Promise<void>
}
