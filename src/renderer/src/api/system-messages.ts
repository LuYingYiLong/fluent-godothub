import type { SystemMessagesResponse } from '../../../shared/godothub-system-messages'

export async function getSystemMessages(): Promise<SystemMessagesResponse> {
  return window.api.systemMessages.getList()
}
