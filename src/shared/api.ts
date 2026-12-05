import type { AuthApi } from './auth'
import type { WorkApi } from './work'
import type { MedalApi } from './medals'
import type {
  WorkPlaySession,
  WorkPlayHeartbeatResponse,
  UserOnlineHeartbeatResponse
} from './godothub-play'

export interface RuntimeVersions {
  electron: string
  chrome: string
  node: string
}

export interface RendererApi {
  auth: AuthApi
  work: WorkApi
  medals: MedalApi
  play: {
    getSession(canonicalPath: string): Promise<WorkPlaySession>
    sendWorkHeartbeat(workId: string, sessionId: string): Promise<WorkPlayHeartbeatResponse>
    sendUserHeartbeat(sessionId: string): Promise<UserOnlineHeartbeatResponse | null>
  }
  getRuntimeVersions(): Promise<RuntimeVersions>
}
