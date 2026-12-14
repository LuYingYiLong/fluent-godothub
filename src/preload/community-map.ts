import { ipcRenderer } from 'electron'
import type { CommunityMapApi } from '@shared/ipc/community-map'

export const communityMapApi: CommunityMapApi = {
  get: (country, requestId) => ipcRenderer.invoke('community-map:get', { country, requestId }),
  cancel: (requestId) => ipcRenderer.invoke('community-map:cancel', requestId)
}
