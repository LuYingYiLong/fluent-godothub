import { useAppSettings } from '@renderer/composables/useAppSettings'
import type {
  ClearCommunityHistoryResponse,
  CommunityHistoryResponse,
  PlayedWorksResponse
} from '@shared/godothub/history'

export function getPlayedWorks(): Promise<PlayedWorksResponse> {
  return window.api.history.getPlayedWorks(useAppSettings().godothubLocale.value)
}

export function getCommunityHistory(): Promise<CommunityHistoryResponse> {
  return window.api.history.getCommunityHistory(useAppSettings().godothubLocale.value)
}

export function clearCommunityHistory(): Promise<ClearCommunityHistoryResponse> {
  return window.api.history.clearCommunityHistory()
}
