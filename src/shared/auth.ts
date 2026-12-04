import type { GodotHubUserRecord } from './godothub-auth'
import type {
  WorkPlaySession,
  WorkPlayHeartbeatResponse,
  UserOnlineHeartbeatResponse
} from './godothub-play'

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
  refreshUserRecord(): Promise<GodotHubUserRecord>
  logout(): Promise<void>
}

export interface RuntimeVersions {
  electron: string
  chrome: string
  node: string
}

export interface RendererApi {
  auth: AuthApi
  play: {
    getSession(canonicalPath: string): Promise<WorkPlaySession>
    sendWorkHeartbeat(workId: string, sessionId: string): Promise<WorkPlayHeartbeatResponse>
    sendUserHeartbeat(sessionId: string): Promise<UserOnlineHeartbeatResponse | null>
  }
  getRuntimeVersions(): Promise<RuntimeVersions>
}
