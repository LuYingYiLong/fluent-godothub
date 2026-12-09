import type { PlatformInfo } from '../../../shared/platform'

export async function getPlatformInfo(): Promise<PlatformInfo> {
  return window.api.getPlatformInfo()
}
