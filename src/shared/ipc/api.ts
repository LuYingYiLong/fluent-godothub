import type { AuthApi } from './auth'
import type { WorkApi } from './work'
import type { WorkUploadApi } from './work-upload'
import type { CatalogApi } from './catalog'
import type { ProfilesApi } from './profiles'
import type { CommunityMapApi } from './community-map'
import type { MedalApi } from './medals'
import type { PlatformInfo } from '../app/platform'
import type { CheckInApi } from './check-in'
import type { WalletApi } from './wallet'
import type { PaymentsApi } from './payments'
import type { SettingsApi } from './settings'
import type { EngineApi } from './engine'
import type { DownloadApi } from './downloads'
import type { AccountSecurityApi } from './account-security'
import type { ApiKeysApi } from './api-keys'
import type { AccountApi } from './account'
import type { ShippingApi } from './shipping'
import type { SystemMessagesApi } from './system-messages'
import type { EngagementApi } from './engagement'
import type { WebPageApi } from './web-page'
import type { TaskRewardsApi } from './task-rewards'
import type { LeaderboardsApi } from './leaderboards'
import type { CreatorTipsApi } from './creator-tips'
import type { CreatorPointsApi } from './creator-points'
import type { CommunityApi } from './community'
import type { HistoryApi } from './history'
import type {
  WorkPlaySessionResult,
  WorkPlayHeartbeatResponse,
  WorkPlayOptions,
  WorkPlayAccess,
  WorkPurchaseOptions,
  WorkPurchaseResult
} from '../godothub/play'

export interface RuntimeVersions {
  electron: string
  chrome: string
  node: string
}

export interface RendererApi {
  webPage: WebPageApi
  taskRewards: TaskRewardsApi
  leaderboards: LeaderboardsApi
  creatorTips: CreatorTipsApi
  creatorPoints: CreatorPointsApi
  community: CommunityApi
  history: HistoryApi
  engagement: EngagementApi
  systemMessages: SystemMessagesApi
  shipping: ShippingApi
  accountSecurity: AccountSecurityApi
  apiKeys: ApiKeysApi
  account: AccountApi
  settings: SettingsApi
  wallet: WalletApi
  payments: PaymentsApi
  checkIn: CheckInApi
  auth: AuthApi
  work: WorkApi
  workUpload: WorkUploadApi
  catalog: CatalogApi
  profiles: ProfilesApi
  communityMap: CommunityMapApi
  medals: MedalApi
  engine: EngineApi
  downloads: DownloadApi
  play: {
    getAccess(canonicalPath: string, locale?: string): Promise<WorkPlayAccess>
    getSession(canonicalPath: string, options?: WorkPlayOptions): Promise<WorkPlaySessionResult>
    purchase(
      canonicalPath: string,
      options: WorkPurchaseOptions,
      locale?: string
    ): Promise<WorkPurchaseResult>
    sendWorkHeartbeat(workId: string, sessionId: string): Promise<WorkPlayHeartbeatResponse>
  }
  getRuntimeVersions(): Promise<RuntimeVersions>
  getPlatformInfo(): Promise<PlatformInfo>
}
