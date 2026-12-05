import type { CheckInStatusResponse } from './godothub-check-in'

export interface CheckInApi {
  getStatus(): Promise<CheckInStatusResponse>
}
