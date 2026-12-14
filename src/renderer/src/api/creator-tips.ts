import type { CreatorTipRequest, CreatorTipResponse } from '@shared/godothub/creator-tips'

export function sendCreatorTip(request: CreatorTipRequest): Promise<CreatorTipResponse> {
  return window.api.creatorTips.sendTip(request)
}
