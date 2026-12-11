import type { MyMedalsResponse } from '@shared/godothub-medals'

export function getMyMedals(): Promise<MyMedalsResponse> {
  return window.api.medals.getMyMedals()
}
