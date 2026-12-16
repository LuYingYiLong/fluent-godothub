import { contextBridge, ipcRenderer } from 'electron'
import type { RendererApi } from '@shared/ipc/api'
import { authApi } from './auth'
import { workApi } from './work'
import { workUploadApi } from './work-upload'
import { catalogApi } from './catalog'
import { profilesApi } from './profiles'
import { communityMapApi } from './community-map'
import { playApi } from './play'
import { medalApi } from './medals'
import { checkInApi } from './check-in'
import { walletApi } from './wallet'
import { paymentsApi } from './payments'
import { settingsApi } from './settings'
import { engineApi } from './engine'
import { downloadApi } from './downloads'
import { accountSecurityApi } from './account-security'
import { apiKeysApi } from './api-keys'
import { accountApi } from './account'
import { shippingApi } from './shipping'
import { systemMessagesApi } from './system-messages'
import { engagementApi } from './engagement'
import { webPageApi } from './web-page'
import { taskRewardsApi } from './task-rewards'
import { leaderboardsApi } from './leaderboards'
import { creatorTipsApi } from './creator-tips'
import { creatorPointsApi } from './creator-points'
import { communityApi } from './community'
import { historyApi } from './history'

const api: RendererApi = {
  webPage: webPageApi,
  taskRewards: taskRewardsApi,
  leaderboards: leaderboardsApi,
  creatorTips: creatorTipsApi,
  creatorPoints: creatorPointsApi,
  community: communityApi,
  history: historyApi,
  engagement: engagementApi,
  systemMessages: systemMessagesApi,
  shipping: shippingApi,
  accountSecurity: accountSecurityApi,
  apiKeys: apiKeysApi,
  account: accountApi,
  settings: settingsApi,
  wallet: walletApi,
  payments: paymentsApi,
  checkIn: checkInApi,
  auth: authApi,
  work: workApi,
  workUpload: workUploadApi,
  catalog: catalogApi,
  profiles: profilesApi,
  communityMap: communityMapApi,
  play: playApi,
  medals: medalApi,
  engine: engineApi,
  downloads: downloadApi,
  getRuntimeVersions: () => ipcRenderer.invoke('app:get-runtime-versions'),
  getPlatformInfo: () => ipcRenderer.invoke('app:get-platform-info')
}

contextBridge.exposeInMainWorld('api', api)
