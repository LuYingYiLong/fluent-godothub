export interface PlatformInfo {
  platform: string
  arch: string
  systemVersion: string
  preferFluentIcons: boolean
}

// Windows 11 桌面系统仍使用 10.0 版本号，初始构建号为 22000
export function shouldPreferFluentIcons(platform: string, systemVersion: string): boolean {
  if (platform !== 'win32') return false

  const match = /^10\.0\.(\d+)(?:\.\d+)?$/.exec(systemVersion)
  return match !== null && Number(match[1]) >= 22000
}
