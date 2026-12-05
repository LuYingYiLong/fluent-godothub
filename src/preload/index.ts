import { contextBridge, ipcRenderer } from 'electron'
import type { RendererApi } from '../shared/api'
import { authApi } from './auth'
import { workApi } from './work'
import { playApi } from './play'
import { medalApi } from './medals'

const api: RendererApi = {
  auth: authApi,
  work: workApi,
  play: playApi,
  medals: medalApi,
  getRuntimeVersions: () => ipcRenderer.invoke('app:get-runtime-versions')
}

contextBridge.exposeInMainWorld('api', api)
