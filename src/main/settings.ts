import settings from 'electron-settings'
import { app } from 'electron'
import { open, stat, unlink } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { join, posix, win32 } from 'node:path'
import { appSettingsSchema, defaultSettings, type AppSettings } from '@shared/app/settings'

const KEY = 'app'

function isNativeDownloadDirectory(directory: string, platform = process.platform): boolean {
  const paths = platform === 'win32' ? win32 : posix
  if (!paths.isAbsolute(directory)) return false
  // Windows 的 /foo 仅表示当前盘根目录，不是可跨环境恢复的完整路径
  if (platform === 'win32') {
    const root = win32.parse(win32.normalize(directory)).root
    return /^[a-z]:\\$/i.test(root) || /^\\\\[^\\]+\\[^\\]+\\$/.test(root)
  }
  return true
}

export function resolveDownloadDirectory(
  directory: string,
  systemDirectory = app.getPath('downloads'),
  platform = process.platform
): string {
  const paths = platform === 'win32' ? win32 : posix
  // 旧配置或从其它操作系统复制来的路径，回退到本机系统下载目录
  return directory && isNativeDownloadDirectory(directory, platform)
    ? paths.normalize(directory)
    : systemDirectory
}

export async function validateDownloadDirectory(directory: string): Promise<void> {
  if (!isNativeDownloadDirectory(directory) || !(await stat(directory)).isDirectory()) {
    throw new Error('Please choose an existing download directory')
  }
  // 实际创建探测文件，兼容 Windows ACL 和 POSIX 权限；不只判断路径字符串
  const probePath = join(directory, `.godothub-write-check-${randomUUID()}`)
  const file = await open(probePath, 'wx', 0o600)
  try {
    await file.close()
  } finally {
    await unlink(probePath)
  }
}

export async function loadSettings(): Promise<AppSettings> {
  const raw = await settings.get(KEY)
  // 兼容旧版 locale；只迁移应用语言，不据此推断内容区域
  const migrated =
    raw && typeof raw === 'object' && !Array.isArray(raw) && !('language' in raw)
      ? {
          ...raw,
          language:
            'locale' in raw && (raw.locale === 'zh-CN' || raw.locale === 'en-US')
              ? raw.locale
              : 'auto'
        }
      : raw
  const parsed = appSettingsSchema.safeParse(migrated ?? {})
  const loaded = parsed.success ? parsed.data : appSettingsSchema.parse(defaultSettings)
  loaded.downloads.directory = resolveDownloadDirectory(loaded.downloads.directory)
  return loaded
}

export async function saveSettings(next: AppSettings): Promise<AppSettings> {
  const validated = appSettingsSchema.parse(next)
  if (validated.downloads.directory && !isNativeDownloadDirectory(validated.downloads.directory)) {
    throw new Error('Download directory must be absolute')
  }
  validated.downloads.directory = resolveDownloadDirectory(validated.downloads.directory)
  const previous = await loadSettings()
  if (validated.downloads.directory !== previous.downloads.directory) {
    await validateDownloadDirectory(validated.downloads.directory)
  }
  await settings.set(KEY, validated as never)
  return validated
}
