import type { AppSettings } from '../app/settings'

export interface SettingsApi {
  get(): Promise<AppSettings>
  save(settings: AppSettings): Promise<AppSettings>
  chooseDownloadDirectory(): Promise<string | null>
  getSystemLanguages(): Promise<string[]>
}
