import { ipcRenderer } from 'electron'
import type { SystemMessagesApi } from '@shared/ipc/system-messages'

export const systemMessagesApi: SystemMessagesApi = {
  getList: () => ipcRenderer.invoke('system-messages:get-list')
}
