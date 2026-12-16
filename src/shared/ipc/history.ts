import type {
  ClearCommunityHistoryResponse,
  CommunityHistoryResponse,
  PlayedWorksResponse
} from '../godothub/history'

export interface HistoryApi {
  getPlayedWorks(locale: string): Promise<PlayedWorksResponse>
  getCommunityHistory(locale: string): Promise<CommunityHistoryResponse>
  clearCommunityHistory(): Promise<ClearCommunityHistoryResponse>
}
