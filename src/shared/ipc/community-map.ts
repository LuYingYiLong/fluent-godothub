import type { CommunityMapResponse } from '../godothub/community-map'

export interface CommunityMapApi {
  get(country: string | undefined, requestId: string): Promise<CommunityMapResponse>
  cancel(requestId: string): Promise<void>
}
