import { ipcRenderer } from 'electron'
import type { CreatorTipsApi } from '@shared/ipc/creator-tips'

export const creatorTipsApi: CreatorTipsApi = {
  sendTip: (request) => ipcRenderer.invoke('creator-tips:send', request)
}
