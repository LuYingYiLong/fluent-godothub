import type { CheckInStatusResponse, DailyCheckInResult } from '../godothub/check-in'

export interface CheckInApi {
  getStatus(): Promise<CheckInStatusResponse>
  dailyCheckIn(): Promise<DailyCheckInResult>
}
