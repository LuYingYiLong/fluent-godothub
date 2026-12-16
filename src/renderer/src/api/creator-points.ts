import type {
  CreatorCommissionResponse,
  CreatorTipsReceivedOptions,
  CreatorTipsReceivedResponse,
  MembershipIncomeResponse,
  UpdateCreatorCommissionResponse
} from '@shared/godothub/creator-points'

export function getReceivedCreatorTips(
  options?: CreatorTipsReceivedOptions
): Promise<CreatorTipsReceivedResponse> {
  return window.api.creatorPoints.getReceivedTips(options)
}

export function getCreatorCommission(): Promise<CreatorCommissionResponse> {
  return window.api.creatorPoints.getCommission()
}

export function updateCreatorCommission(
  percent: number
): Promise<UpdateCreatorCommissionResponse> {
  return window.api.creatorPoints.updateCommission(percent)
}

export function getCreatorMembershipIncome(currency?: string): Promise<MembershipIncomeResponse> {
  return window.api.creatorPoints.getMembershipIncome(currency)
}
