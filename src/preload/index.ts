import { contextBridge, ipcRenderer } from 'electron'
import type { RendererApi } from '../shared/api'
import { authApi } from './auth'
import { workApi } from './work'
import { playApi } from './play'
import { medalApi } from './medals'
import { checkInApi } from './check-in'
import { walletApi } from './wallet'
import { settingsApi } from './settings'

const api: RendererApi = {
  settings: settingsApi,
  wallet: walletApi,
  checkIn: checkInApi,
  auth: authApi,
  work: workApi,
  play: playApi,
  medals: medalApi,
  getRuntimeVersions: () => ipcRenderer.invoke('app:get-runtime-versions'),
  getPlatformInfo: () => ipcRenderer.invoke('app:get-platform-info')
}

contextBridge.exposeInMainWorld('api', api)
