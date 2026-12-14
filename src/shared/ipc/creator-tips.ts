import type { CreatorTipRequest, CreatorTipResponse } from '../godothub/creator-tips'

export interface CreatorTipsApi {
  sendTip(request: CreatorTipRequest): Promise<CreatorTipResponse>
}
