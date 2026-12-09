import { WorkDetailsResponse } from '../types/godothub'

const SYSTEM_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

export function getGodothubWorkImageUrl(id: string, image: string): string {
  return `https://s1.godothub.com/s/pb/pbc_works_0001/${id}/${image}`
}

export function getGodothubAuthorImageUrl(id: string, avatar: string): string {
  return `https://s1.godothub.com/s/pb/_pb_users_auth_/${id}/${avatar}`
}

export function getGodothubMedalImageUrl(collectionId: string, id: string, icon: string): string {
  return `https://s1.godothub.com/s/pb/${encodeURIComponent(collectionId)}/${encodeURIComponent(id)}/${encodeURIComponent(icon)}`
}

/**
 * 是否有可直接在浏览器里运行的网页构建
 * 注意：要遍历所有包的所有 target，因为一个作品可能同时有 windows 和 web 两个包
 */
export function supportsWebRuntime(work: WorkDetailsResponse): boolean {
  return work.package_manifest.some((entry) =>
    entry.targets.some((target) => target.platform === 'web')
  )
}

export type LocalizedDateFormat = 'date' | 'dateTime'

export interface FormatLocalizedDateOptions {
  format?: LocalizedDateFormat
  timeZone?: string
}

export function formatLocalizedDate(
  value: string,
  locale: string,
  options: FormatLocalizedDateOptions = {}
): string {
  const { format = 'date', timeZone = SYSTEM_TIME_ZONE } = options
  const normalizedValue = value.replace(/^(\d{4}-\d{2}-\d{2}) /, '$1T')
  const date = new Date(normalizedValue)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return new Intl.DateTimeFormat(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    ...(format === 'dateTime' ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : {}),
    timeZone
  }).format(date)
}

export function getOnlineDurationParts(seconds: number): { days: number; hours: number } {
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor((seconds % 86400) / 3600)
  }
}
