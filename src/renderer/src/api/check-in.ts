import type { CheckInStatusResponse } from '../../../shared/godothub-check-in'

export async function getCheckInStatus(): Promise<CheckInStatusResponse> {
  return window.api.checkIn.getStatus()
}
