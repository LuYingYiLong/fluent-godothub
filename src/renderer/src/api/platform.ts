import type { PlatformInfo } from '@shared/app/platform'

export async function getPlatformInfo(): Promise<PlatformInfo> {
  return window.api.getPlatformInfo()
}
