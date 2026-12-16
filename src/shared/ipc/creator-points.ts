import type {
  CreatorCommissionPercent,
  CreatorCommissionResponse,
  CreatorTipsReceivedOptions,
  CreatorTipsReceivedResponse,
  MembershipIncomeResponse,
  UpdateCreatorCommissionResponse
} from '../godothub/creator-points'

export interface CreatorPointsApi {
  getReceivedTips(options?: CreatorTipsReceivedOptions): Promise<CreatorTipsReceivedResponse>
  getCommission(): Promise<CreatorCommissionResponse>
  updateCommission(percent: CreatorCommissionPercent): Promise<UpdateCreatorCommissionResponse>
  getMembershipIncome(currency?: string): Promise<MembershipIncomeResponse>
}
