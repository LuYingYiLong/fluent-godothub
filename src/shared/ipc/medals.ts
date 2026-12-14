import type { MyMedalsResponse } from '../godothub/medals'

export interface MedalApi {
  getMyMedals(): Promise<MyMedalsResponse>
}
