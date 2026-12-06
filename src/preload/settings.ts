import { ipcRenderer } from 'electron'
import type { SettingsApi } from '../shared/settings'

export const settingsApi: SettingsApi = {
  get: () => ipcRenderer.invoke('settings.get'),
  save: (settings) => ipcRenderer.invoke('settings.save', settings)
}
