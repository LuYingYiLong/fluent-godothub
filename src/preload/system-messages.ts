import { ipcRenderer } from 'electron'
import type { SystemMessagesApi } from '../shared/system-messages'

export const systemMessagesApi: SystemMessagesApi = {
  getList: () => ipcRenderer.invoke('system-messages:get-list')
}
