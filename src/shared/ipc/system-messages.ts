import type { SystemMessagesResponse } from '../godothub/system-messages'

export interface SystemMessagesApi {
  getList(): Promise<SystemMessagesResponse>
}
