import type { CheckInStatusResponse, DailyCheckInResult } from '../../../shared/godothub-check-in'

export async function getCheckInStatus(): Promise<CheckInStatusResponse> {
  return window.api.checkIn.getStatus()
}

export async function dailyCheckIn(): Promise<DailyCheckInResult> {
  return window.api.checkIn.dailyCheckIn()
}
