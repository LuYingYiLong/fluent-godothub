import type { AuthApi } from './auth'
import type { WorkApi } from './work'
import type { MedalApi } from './medals'
import type { PlatformInfo } from './platform'
import type { CheckInApi } from './check-in'
import type { WalletApi } from './wallet'
import type { SettingsApi } from './settings'
import type { WorkPlaySession, WorkPlayHeartbeatResponse, WorkPlayOptions } from './godothub-play'

export interface RuntimeVersions {
  electron: string
  chrome: string
  node: string
}

export interface RendererApi {
  settings: SettingsApi
  wallet: WalletApi
  checkIn: CheckInApi
  auth: AuthApi
  work: WorkApi
  medals: MedalApi
  play: {
    getSession(canonicalPath: string, options?: WorkPlayOptions): Promise<WorkPlaySession>
    sendWorkHeartbeat(workId: string, sessionId: string): Promise<WorkPlayHeartbeatResponse>
  }
  getRuntimeVersions(): Promise<RuntimeVersions>
  getPlatformInfo(): Promise<PlatformInfo>
}
