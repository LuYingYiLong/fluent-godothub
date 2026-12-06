import settings from 'electron-settings'
import { appSettingsSchema, defaultSettings, type AppSettings } from '../shared/settings'

const KEY = 'app'

export async function loadSettings(): Promise<AppSettings> {
  const raw = await settings.get(KEY)
  const parsed = appSettingsSchema.safeParse(raw ?? {})
  return parsed.success ? parsed.data : { ...defaultSettings }
}

export async function saveSettings(next: AppSettings): Promise<AppSettings> {
  const validated = appSettingsSchema.parse(next)
  await settings.set(KEY, validated as never)
  return validated
}
